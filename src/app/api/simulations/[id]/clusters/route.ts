import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';
import { requireAuth } from '../../../../lib/auth';
import { getSubscription } from '../../../../lib/database-extended';
import { getEffectiveAIConfig, callAIChatCompletion } from '../../../../lib/aiConfig';
import { sanitizeErrorMessage } from '../../../../lib/errors';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!id || id === 'undefined' || id === 'null' || !UUID_REGEX.test(id)) {
    return NextResponse.json({ clusters: [] });
  }
  try {
    const clusters = await prisma.cluster.findMany({
      where: { simulationId: id },
      include: {
        quotes: true,
        agents: {
          include: { agent: true }
        }
      },
      orderBy: { size: 'desc' }
    });
    return NextResponse.json({ clusters });
  } catch (error) {
    console.error('Failed to get clusters:', error);
    return NextResponse.json(
      { error: sanitizeErrorMessage(error, 'Failed to fetch user segments.') },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  
  try {
    let userId;
    try {
      userId = await requireAuth();
    } catch {
      userId = '00000000-0000-0000-0000-000000000000';
    }

    let isFreePlan = true;
    try {
      const subscription = await getSubscription(userId);
      isFreePlan = !subscription || subscription?.plan === 'free';
    } catch {
      isFreePlan = true;
    }
    const maxSegments = isFreePlan ? 2 : 4;
    const maxItems = isFreePlan ? 3 : 5;

    const simulation = await prisma.simulation.findUnique({
      where: { id },
      include: { session: true }
    });

    if (!simulation) {
      return NextResponse.json({ error: 'Simulation not found' }, { status: 404 });
    }

    // 1. Fetch personas (with fallback to simulation_agents)
    let personas = await prisma.persona.findMany({
      where: {
        sessionId: simulation.sessionId,
        status: { not: 'deleted' }
      }
    });

    if (personas.length === 0) {
      const simAgents = await prisma.simulationAgent.findMany({
        where: { simulationId: id },
        include: { persona: true }
      });
      personas = simAgents.map(sa => sa.persona).filter(Boolean);
    }

    if (personas.length === 0) {
      return NextResponse.json({ error: 'No personas found for simulation' }, { status: 400 });
    }

    // 2. Fetch interview messages
    const messages = await prisma.message.findMany({
      where: { sessionId: simulation.sessionId },
      orderBy: { createdAt: 'asc' }
    });

    // Group messages by persona
    const messagesByPersona: Record<string, typeof messages> = {};
    for (const msg of messages) {
      if (msg.personaId) {
        if (!messagesByPersona[msg.personaId]) {
          messagesByPersona[msg.personaId] = [];
        }
        messagesByPersona[msg.personaId].push(msg);
      }
    }

    const isDirectData = Boolean(
      simulation.mode === 'data_upload' ||
      (simulation.featureInput && (simulation.featureInput as any).isDirectData)
    );

    const interviewedCount = Object.values(messagesByPersona).filter(h => h.some(m => m.role === 'assistant')).length;
    if (!isDirectData && interviewedCount < 5) {
      return NextResponse.json({
        error: `Minimum of 5 1:1 user interviews required to generate segmentation. Current completed interviews: ${interviewedCount}/5.`
      }, { status: 400 });
    }

    // 3. Format data for LLM
    let agentData = '';
    if (isDirectData) {
      agentData = personas.map(p => {
        const em = (p as any).empathyMap || {};
        return `Agent ID: ${p.id}\nName: ${p.name} (${p.archetype || p.role})\nGoals: ${JSON.stringify(p.goals)}\nFrustrations: ${JSON.stringify(p.frustrations)}\nEmpathy Map Says: ${JSON.stringify(em.says || [])}\nEmpathy Map Thinks: ${JSON.stringify(em.thinks || [])}\n`;
      }).join('\n---\n');
    } else {
      const interviewedPersonas = personas.filter(p => {
        const msgs = messagesByPersona[p.id] || [];
        return msgs.some(m => m.role === 'assistant');
      });

      const targetCohort = interviewedPersonas.length > 0 ? interviewedPersonas : personas;
      agentData = targetCohort.map(p => {
        const msgs = messagesByPersona[p.id] || [];
        const transcript = msgs.map(m => `${m.role === 'user' ? 'Interviewer' : p.name}: ${m.content}`).join('\n');
        return `Agent ID: ${p.id}\nName: ${p.name}\nArchetype: ${p.archetype}\nTranscript:\n${transcript || 'No conversation transcript recorded.'}\n---\n`;
      }).join('\n');
    }

    const featureIdea = simulation.featureInput && typeof simulation.featureInput === 'object' && 'idea' in simulation.featureInput 
        ? (simulation.featureInput as any).idea 
        : 'Target UX Feature';

    const prompt = `You are an expert UX Researcher analyzing a simulation for the feature: "${featureIdea}".

Below is the transcript data for various synthetic agents from 1:1 user interviews. 

Your task is to:
1. Extract behavioral signals strictly from the transcripts. DO NOT hallucinate features or assumptions not mentioned in the chat.
2. Group the agents into Meaningful Segments (Meaning Extraction). Create 1 to ${maxSegments} segments based on their signals purely grounded in the transcript data.
3. For each segment, generate deep insights.

Constraints:
- Max segments: ${maxSegments}
- Max quotes per segment: ${maxItems}
- Max patterns per segment: ${maxItems}
- NO HALLUCINATIONS. Quotes MUST be exact quotes copy-pasted from the provided agent transcripts. 
- Ignore agents with no meaningful interview data.

Respond ONLY with a JSON array of segments, using this exact schema:
[
  {
    "title": "Short descriptive title",
    "summary": "2-3 lines summarizing the cluster",
    "emotional_tone": { "frustration": 0.8, "excitement": 0.2 },
    "key_patterns": ["Pattern 1", "Pattern 2"],
    "conflicts": ["Tension or conflict 1"],
    "quotes": ["Exact quote 1 from transcript", "Exact quote 2 from transcript"],
    "agent_ids": ["Exact agent UUID from data"]
  }
]

Agent Data:
${agentData}
`;

    const aiConfig = getEffectiveAIConfig(request);

    const { content } = await callAIChatCompletion(aiConfig, {
      messages: [{ role: 'user', content: prompt }],
      system: 'You are an expert UX researcher and behavioral segment analyst. Always respond strictly with a valid JSON array only, without markdown formatting or code fences.',
      temperature: 0.3,
      max_tokens: 4000,
    });

    // Clean up JSON response
    let cleaned = content.trim();
    cleaned = cleaned.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    const startIndex = cleaned.indexOf('[');
    const endIndex = cleaned.lastIndexOf(']');
    if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
      cleaned = cleaned.substring(startIndex, endIndex + 1);
    }

    let parsedClusters: any[] = [];
    try {
      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed)) {
        parsedClusters = parsed;
      } else if (parsed && typeof parsed === 'object') {
        const arr = Object.values(parsed).find(v => Array.isArray(v));
        parsedClusters = (arr as any[]) || [parsed];
      }
    } catch {
      console.error('[CLUSTERS] Failed to parse LLM segmentation response. Raw content:', content);
      return NextResponse.json({
        error: 'Failed to parse AI response into valid segments. Please try regenerating.'
      }, { status: 502 });
    }

    if (!Array.isArray(parsedClusters) || parsedClusters.length === 0) {
      return NextResponse.json({
        error: 'AI did not return any valid segments. Please try regenerating.'
      }, { status: 502 });
    }

    // Wake up the DB connection pool after LLM response
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (e) {
      console.warn('DB wakeup query notice:', e);
    }

    // Safely delete existing clusters and relations for this simulation
    try {
      const existing = await prisma.cluster.findMany({
        where: { simulationId: id },
        select: { id: true }
      });
      const clusterIds = existing.map(c => c.id);
      if (clusterIds.length > 0) {
        await prisma.clusterQuote.deleteMany({
          where: { clusterId: { in: clusterIds } }
        }).catch(() => {});
        await prisma.clusterAgent.deleteMany({
          where: { clusterId: { in: clusterIds } }
        }).catch(() => {});
        await prisma.cluster.deleteMany({
          where: { simulationId: id }
        }).catch(() => {});
      }
    } catch (cleanErr) {
      console.warn('Existing clusters cleanup notice:', cleanErr);
    }

    // Store in DB with sanitization
    const savedClusters = [];
    for (let i = 0; i < parsedClusters.length; i++) {
      const c = parsedClusters[i];
      if (!c || typeof c !== 'object') continue;

      const title = String(c.title || c.name || `User Segment ${i + 1}`).trim();
      const summary = String(c.summary || c.description || 'Segment synthesized from user interview data').trim();

      const rawQuotes = Array.isArray(c.quotes) ? c.quotes : [];
      const cleanQuotes = rawQuotes
        .map((q: any) => (typeof q === 'string' ? q.trim() : (q?.quote ? String(q.quote).trim() : '')))
        .filter(Boolean);

      const rawAgentIds = Array.isArray(c.agent_ids) ? c.agent_ids : (Array.isArray(c.agents) ? c.agents : []);
      const matchedAgentIds: string[] = [];
      for (const aId of rawAgentIds) {
        const idStr = String(typeof aId === 'object' && aId?.id ? aId.id : aId).trim();
        const found = personas.find(p => p.id === idStr || p.name.toLowerCase() === idStr.toLowerCase());
        if (found && !matchedAgentIds.includes(found.id)) {
          matchedAgentIds.push(found.id);
        }
      }

      if (matchedAgentIds.length === 0 && personas.length > 0) {
        const fallback = personas[i % personas.length];
        if (fallback) matchedAgentIds.push(fallback.id);
      }

      const cluster = await prisma.cluster.create({
        data: {
          simulationId: id,
          title,
          summary,
          size: matchedAgentIds.length,
          emotionalTone: typeof c.emotional_tone === 'object' && c.emotional_tone ? c.emotional_tone : {},
          keyPatterns: Array.isArray(c.key_patterns) ? c.key_patterns : [],
          conflicts: Array.isArray(c.conflicts) ? c.conflicts : [],
          quotes: {
            create: cleanQuotes.map((q: string) => ({ quote: q }))
          },
          agents: {
            create: matchedAgentIds.map((agentId: string) => ({ agentId }))
          }
        },
        include: {
          quotes: true,
          agents: { include: { agent: true } }
        }
      });
      savedClusters.push(cluster);
    }

    return NextResponse.json({ clusters: savedClusters });
  } catch (error: any) {
    console.error('Failed to generate clusters:', error);
    return NextResponse.json({
      error: sanitizeErrorMessage(error, 'Failed to generate user segments.')
    }, { status: 500 });
  }
}
