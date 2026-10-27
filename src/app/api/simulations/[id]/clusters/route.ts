import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';
import { startLLMTracking } from '../../../../lib/observability';
import { requireAuth } from '../../../../lib/auth';
import { getSubscription } from '../../../../lib/database-extended';

import { getEffectiveAIConfig } from '../../../../lib/aiConfig';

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
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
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
    } catch (e) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const subscription = await getSubscription(userId);
    const isFreePlan = subscription?.plan === 'free';
    const maxSegments = isFreePlan ? 2 : 4;
    const maxItems = isFreePlan ? 2 : 5;

    const simulation = await prisma.simulation.findUnique({
      where: { id },
      include: { session: true }
    });

    if (!simulation) {
      return NextResponse.json({ error: 'Simulation not found' }, { status: 404 });
    }

    // 1. Fetch data
    const personas = await prisma.persona.findMany({
      where: { sessionId: simulation.sessionId }
    });

    const messages = await prisma.message.findMany({
      where: { sessionId: simulation.sessionId },
      orderBy: { createdAt: 'asc' }
    });

    if (personas.length === 0) {
      return NextResponse.json({ error: 'No personas found for simulation' }, { status: 400 });
    }

    // Check if clusters already exist, delete them if they do
    await prisma.cluster.deleteMany({
      where: { simulationId: id }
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
      return NextResponse.json({ error: 'Minimum of 5 1:1 user interviews required to generate segmentation. Please interview at least 5 different agents.' }, { status: 400 });
    }

    // Format data for LLM
    let agentData = '';
    if (isDirectData) {
      agentData = personas.map(p => {
        const em = (p as any).empathyMap || {};
        return `Persona: ${p.name} (${p.archetype || p.role})\nGoals: ${JSON.stringify(p.goals)}\nFrustrations: ${JSON.stringify(p.frustrations)}\nEmpathy Map Says: ${JSON.stringify(em.says || [])}\nEmpathy Map Thinks: ${JSON.stringify(em.thinks || [])}\n`;
      }).join('\n---\n');
    } else {
      const interviewedPersonas = personas.filter(p => {
        const msgs = messagesByPersona[p.id] || [];
        return msgs.some(m => m.role === 'assistant'); // Must have at least one response
      });

      agentData = interviewedPersonas.map(p => {
        const msgs = messagesByPersona[p.id] || [];
        const transcript = msgs.map(m => `${m.role === 'user' ? 'Interviewer' : p.name}: ${m.content}`).join('\n');
        return `Agent ID: ${p.id}\nName: ${p.name}\nArchetype: ${p.archetype}\nTranscript:\n${transcript}\n---\n`;
      }).join('\n');
    }

    const featureIdea = simulation.featureInput && typeof simulation.featureInput === 'object' && 'idea' in simulation.featureInput 
        ? (simulation.featureInput as any).idea 
        : 'Unknown feature';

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
    "emotional_tone": { "frustration": 0.8, "excitement": 0.2 }, // Use labels and 0.0-1.0 scores
    "key_patterns": ["Pattern 1", "Pattern 2"],
    "conflicts": ["Tension or conflict 1"],
    "quotes": ["Exact quote 1 from transcript", "Exact quote 2 from transcript"],
    "agent_ids": ["uuid-1", "uuid-2"] // Must be EXACT Agent IDs from the input
  }
]

Agent Data:
${agentData}
`;

    const aiConfig = getEffectiveAIConfig(request);

    const response = await fetch(aiConfig.endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${aiConfig.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: aiConfig.model,
        messages: [
          { role: 'system', content: 'You are an expert UX researcher. Always respond with a valid JSON array only, no markdown formatting.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 100000,
      }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      console.error('LLM API error data:', errData);
      throw new Error(`LLM API error: ${response.status}`);
    }

    const data = await response.json();
    let content = data.choices?.[0]?.message?.content || '';
    
    // Clean up JSON response
    content = content.trim();
    content = content.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    const startIndex = content.indexOf('[');
    const endIndex = content.lastIndexOf(']');
    if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
      content = content.substring(startIndex, endIndex + 1);
    }
    
    let parsedClusters: any[] = [];
    try {
      parsedClusters = JSON.parse(content);
      if (!Array.isArray(parsedClusters)) {
        console.warn('LLM returned JSON but not an array:', parsedClusters);
        // If it wrapped it in an object like { segments: [...] }, try to extract it
        if (parsedClusters && typeof parsedClusters === 'object') {
          const possibleArray = Object.values(parsedClusters).find(v => Array.isArray(v));
          if (possibleArray) parsedClusters = possibleArray as any[];
          else parsedClusters = [parsedClusters]; // Just wrap the object in an array
        } else {
          parsedClusters = [];
        }
      }
    } catch (e) {
      console.error('Failed to parse LLM segmentation response. Raw content:', content);
      return NextResponse.json({ error: 'Failed to parse AI response into valid segments.' }, { status: 502 });
    }
    
    const savedClusters = [];

    // Wake up the DB connection pool after long LLM wait
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (e) {
      console.warn('DB wakeup query failed, proceeding anyway:', e);
    }

    // Store in DB with retry logic for dropped idle connections
    for (const c of parsedClusters) {
      let retryCount = 0;
      let cluster = null;
      
      while (retryCount < 3) {
        try {
          cluster = await prisma.cluster.create({
        data: {
          simulationId: id,
          title: c.title,
          summary: c.summary,
          size: c.agent_ids?.length || 0,
          emotionalTone: c.emotional_tone || {},
          keyPatterns: c.key_patterns || [],
          conflicts: c.conflicts || [],
          quotes: {
            create: (c.quotes || []).map((q: string) => ({ quote: q }))
          },
          agents: {
            create: (c.agent_ids || []).filter((agentId: string) => personas.some(p => p.id === agentId)).map((agentId: string) => ({
              agentId
            }))
          }
        },
        include: {
          quotes: true,
          agents: { include: { agent: true } }
        }
      });
          savedClusters.push(cluster);
          break; // Success, break out of retry loop
        } catch (dbErr) {
          console.error(`DB save failed for cluster "${c.title}" (Attempt ${retryCount + 1}):`, dbErr);
          retryCount++;
          if (retryCount >= 3) throw dbErr;
          await new Promise(resolve => setTimeout(resolve, 1500)); // Wait before retry
        }
      }
    }

    return NextResponse.json({ clusters: savedClusters });
  } catch (error) {
    console.error('Failed to generate clusters:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
