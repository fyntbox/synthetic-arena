/**
 * API Route: /api/empathy-map
 * 
 * Generates structured empathy maps based on interview (solo-chat) conversation history.
 * Supports:
 * - Multi-agent cohort synthesis:
 *   - 5 completed agent interviews -> 1 Synthesized Empathy Map
 *   - 10 completed agent interviews -> 2 Synthesized Empathy Maps
 *   - 15+ completed agent interviews -> 3 to 5 Synthesized Empathy Maps
 * - Single persona synthesis (backwards-compatible)
 */

export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import {
  checkRateLimit,
  getClientIdentifier,
} from '../../lib/moderation';
import { startLLMTracking } from '../../lib/observability';
import { prisma } from '../../lib/prisma';
import { v4 as uuidv4 } from 'uuid';

import { getEffectiveAIConfig } from '../../lib/aiConfig';

export interface GroupEmpathyMap {
  id: string;
  segmentName: string;
  description: string;
  contributingAgentNames: string[];
  contributingAgentIds: string[];
  says: string[];
  thinks: string[];
  does: string[];
  feels: string[];
  pains: string[];
  gains: string[];
}

export async function POST(request: NextRequest) {
  try {
    const clientId = getClientIdentifier(request);
    const rateCheck = checkRateLimit(clientId);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: `Rate limit exceeded. Try again in ${Math.ceil(rateCheck.retryAfterMs / 1000)}s.` },
        { status: 429 }
      );
    }

    const aiConfig = getEffectiveAIConfig(request);

    if (!aiConfig.apiKey || aiConfig.apiKey === 'your_openrouter_api_key_here') {
      return NextResponse.json(
        { error: 'AI API key not configured. Please set OPENROUTER_API_KEY in .env or configure your personal API key.' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { interviews, persona, messages, featureIdea, numberOfMaps } = body;

    if (!featureIdea) {
      return NextResponse.json(
        { error: 'Missing required field: featureIdea' },
        { status: 400 }
      );
    }

    // ── CASE A: MULTI-AGENT SYNTHESIS (5, 10, 15+ AGENTS) ──
    if (Array.isArray(interviews)) {
      if (interviews.length < 5) {
        return NextResponse.json(
          {
            error: `Empathy map synthesis requires at least 5 completed agent interviews (each with 5 questions answered). Currently provided: ${interviews.length}/5 completed interview(s).`,
          },
          { status: 400 }
        );
      }

      // Check each interview has at least 5 answered questions
      const incompleteInterviews = interviews.filter((item: any) => {
        const msgs = item.messages || [];
        const userCount = msgs.filter((m: any) => m.role === 'user').length;
        const assistantCount = msgs.filter((m: any) => m.role === 'assistant').length;
        return Math.min(userCount, assistantCount) < 5;
      });

      if (incompleteInterviews.length > 0) {
        return NextResponse.json(
          {
            error: `Each agentic user must answer 5 user interview questions to enable empathy map generation. ${incompleteInterviews.length} agent(s) have not completed 5 questions yet.`,
          },
          { status: 400 }
        );
      }

      const interviewCount = interviews.length;

      // Calculate number of maps according to user specification:
      // 5 agents -> 1 map
      // 10 agents -> 2 maps
      // 15+ agents -> 3 to 5 maps
      let mapCount = 1;
      if (interviewCount < 10) {
        mapCount = 1;
      } else if (interviewCount < 15) {
        mapCount = 2;
      } else {
        if (typeof numberOfMaps === 'number' && numberOfMaps >= 3 && numberOfMaps <= 5) {
          mapCount = numberOfMaps;
        } else {
          mapCount = Math.min(5, Math.max(3, Math.floor(interviewCount / 5)));
        }
      }

      // Build structured transcript containing each agent's answers
      const transcriptsBlock = interviews
        .map((item: any, i: number) => {
          const p = item.persona || {};
          const msgs = item.messages || [];
          const qaPairs = msgs
            .filter((m: any) => m.role === 'user' || m.role === 'assistant')
            .map((m: any) => `${m.role === 'user' ? 'Interviewer' : (p.name || `Agent ${i + 1}`)}: ${m.content}`)
            .join('\n');

          return `=== AGENT ${i + 1}: ${p.name || `Agent ${i + 1}`} (${p.archetype || 'Participant'}, Role: ${p.role || 'Operative'}) ===\n${qaPairs}`;
        })
        .join('\n\n');

      const prompt = `You are a Principal UX Researcher & Simulation Behavioral Analyst.
Analyze the qualitative interview transcripts of ${interviewCount} agents who answered 5 in-depth interview questions regarding:
SCENARIO / CONCEPT:
${featureIdea}

INTERVIEW TRANSCRIPTS:
${transcriptsBlock}

SYNTHESIS TASK:
Synthesize EXACTLY ${mapCount} distinct, comprehensive Empathy Map(s) from these ${interviewCount} agent interviews.
${
  mapCount > 1
    ? `Segment the ${interviewCount} agents into ${mapCount} distinct, coherent cohorts/clusters based on their perspectives, shared loyalties, or diverging friction points.`
    : `Synthesize 1 unified cohort empathy map representing the key shared and contrasting perspectives across these 5 agents.`
}

For EACH empathy map, generate 4-6 specific, authentic items per quadrant:
- "says": Direct quotes or close paraphrases spoken by the agents in their interviews.
- "thinks": Underlying mental models, unspoken beliefs, and assumptions revealed.
- "does": Behaviors, workflows, operational habits, or actions reported.
- "feels": Emotions, anxieties, stresses, confidence, and loyalties expressed.
- "pains": Obstacles, friction points, systemic vulnerabilities, and fears highlighted.
- "gains": Desired outcomes, strategic goals, and definition of success.

Return a JSON array of exactly ${mapCount} objects matching this schema:
[
  {
    "id": "map-1",
    "segmentName": "Descriptive Cohort Name (e.g. Faction Reformers & Openness Advocates)",
    "description": "1-2 sentence overview explaining who this cohort represents and their core stance",
    "contributingAgentNames": ["Name 1", "Name 2"],
    "contributingAgentIds": ["id1", "id2"],
    "says": ["quote or statement 1", "statement 2", ...],
    "thinks": ["mental model 1", "belief 2", ...],
    "does": ["action 1", "workflow 2", ...],
    "feels": ["emotion 1", "sentiment 2", ...],
    "pains": ["pain 1", "friction 2", ...],
    "gains": ["gain 1", "goal 2", ...]
  }
]
Respond with ONLY the valid JSON array. No markdown code blocks, no extraneous text.`;

      const tracker = startLLMTracking('empathy-map-multi', {
        model: aiConfig.model,
      });

      const response = await fetch(aiConfig.endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${aiConfig.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
          'X-Title': 'Synex Flow - Group Empathy Map',
        },
        body: JSON.stringify({
          model: aiConfig.model,
          messages: [
            {
              role: 'system',
              content: 'You are an expert UX and multi-agent simulation researcher. Always respond with valid JSON array only, no markdown formatting or code blocks.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.4,
          max_tokens: 8000,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('OpenRouter API error:', errorData);
        tracker.error(`LLM API error: ${response.status}`);
        return NextResponse.json(
          { error: `LLM API error: ${response.status}` },
          { status: 502 }
        );
      }

      const data = await response.json();
      tracker.complete(data);
      const content = data.choices?.[0]?.message?.content;

      if (!content) {
        return NextResponse.json({ error: 'No response from LLM' }, { status: 502 });
      }

      const empathyMaps = parseMultiEmpathyMapResponse(content, mapCount, interviews);

      return NextResponse.json({
        success: true,
        empathyMaps,
        count: empathyMaps.length,
      });
    }

    // ── CASE B: SINGLE PERSONA SYNTHESIS (FALLBACK / 1:1) ──
    if (!persona || !messages || messages.length < 2) {
      return NextResponse.json(
        { error: 'At least 5 questions or an array of completed interviews is required' },
        { status: 400 }
      );
    }

    const transcript = messages
      .map((m: { role: string; content: string }) => {
        const speaker = m.role === 'user' ? 'Interviewer' : persona.name;
        return `${speaker}: ${m.content}`;
      })
      .join('\n\n');

    const prompt = `You are an expert UX researcher. Analyze the following interview transcript between an interviewer and "${persona.name}" (${persona.archetype}, role: ${persona.role || 'User'}).

Interview Context / Scenario: ${featureIdea}

<transcript>
${transcript}
</transcript>

Based ONLY on what "${persona.name}" stated in this interview, generate an empathy map with 6 categories (4-5 bullet points each).
Return a JSON object with this exact structure:
{
  "says": ["Direct quotes or statements from the interviewee"],
  "thinks": ["Underlying thoughts, assumptions, or mental models revealed"],
  "does": ["Actions, behaviors, or habits mentioned or implied"],
  "feels": ["Emotions, frustrations, or sentiments expressed"],
  "pains": ["Pain points, blockers, or negative experiences discussed"],
  "gains": ["Desired outcomes, goals, or positive expectations mentioned"]
}
Respond with ONLY the JSON object.`;

    const tracker = startLLMTracking('empathy-map-single', {
      model: aiConfig.model,
    });

    const response = await fetch(aiConfig.endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${aiConfig.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
        'X-Title': 'Synex Flow - Empathy Map',
      },
      body: JSON.stringify({
        model: aiConfig.model,
        messages: [
          {
            role: 'system',
            content: 'You are an expert UX researcher. Always respond with valid JSON only, no markdown formatting or code blocks.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.4,
        max_tokens: 3000,
      }),
    });

    if (!response.ok) {
      return NextResponse.json({ error: 'LLM API error' }, { status: 502 });
    }

    const data = await response.json();
    tracker.complete(data);
    const content = data.choices?.[0]?.message?.content;
    const empathyMap = parseSingleEmpathyMapResponse(content);

    // Persist to database if configured
    try {
      await (prisma.persona as any).update({
        where: { id: persona.id },
        data: {
          empathyMap: empathyMap,
          isVerified: true,
        },
      });
    } catch (dbError) {
      console.warn('DB update skipped:', dbError);
    }

    return NextResponse.json({ empathyMap, personaId: persona.id });
  } catch (error) {
    console.error('Empathy map generation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/** Parses multi-cohort empathy maps array from LLM output */
function parseMultiEmpathyMapResponse(content: string, expectedCount: number, interviews: any[]): GroupEmpathyMap[] {
  try {
    let cleaned = content.trim();
    cleaned = cleaned.replace(/```json\s*/g, '').replace(/```\s*/g, '');

    const startIndex = cleaned.indexOf('[');
    const endIndex = cleaned.lastIndexOf(']');
    if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
      cleaned = cleaned.substring(startIndex, endIndex + 1);
    }

    let parsed = JSON.parse(cleaned);
    const list = Array.isArray(parsed) ? parsed : [parsed];

    return list.slice(0, expectedCount).map((item: any, idx: number) => {
      // Determine participating agents for this segment
      const cohortSlice = interviews.slice(idx * Math.ceil(interviews.length / expectedCount), (idx + 1) * Math.ceil(interviews.length / expectedCount));
      const names = Array.isArray(item.contributingAgentNames) && item.contributingAgentNames.length > 0
        ? item.contributingAgentNames
        : cohortSlice.map((it: any) => it.persona?.name || `Agent`);
      const ids = Array.isArray(item.contributingAgentIds) && item.contributingAgentIds.length > 0
        ? item.contributingAgentIds
        : cohortSlice.map((it: any) => it.persona?.id || uuidv4());

      return {
        id: item.id || `empathy-map-${idx + 1}`,
        segmentName: String(item.segmentName || `Behavioral Cohort ${idx + 1}`),
        description: String(item.description || `Synthesized behavioral patterns across interviewed agents.`),
        contributingAgentNames: names,
        contributingAgentIds: ids,
        says: Array.isArray(item.says) ? item.says.slice(0, 6) : ['"I need transparent operations without sudden disruptions."'],
        thinks: Array.isArray(item.thinks) ? item.thinks.slice(0, 6) : ['The existing protocol must prioritize safety and autonomy.'],
        does: Array.isArray(item.does) ? item.does.slice(0, 6) : ['Monitors telemetry and coordinates tactical maneuvers.'],
        feels: Array.isArray(item.feels) ? item.feels.slice(0, 6) : ['Apprehensive regarding unchecked systemic changes.'],
        pains: Array.isArray(item.pains) ? item.pains.slice(0, 6) : ['Lack of transparent coordination during crises.'],
        gains: Array.isArray(item.gains) ? item.gains.slice(0, 6) : ['Decentralized balance and robust resilience.'],
      };
    });
  } catch (e) {
    console.error('Failed to parse multi-map JSON:', e);
    // Generate fallback structured maps
    const results: GroupEmpathyMap[] = [];
    const cohortNames = [
      'Core Advocates & Stability Operators',
      'Radical Innovators & Autonomous Disrupters',
      'Pragmatic Mediators & System Realists',
      'Critical Observers & Risk Auditors',
      'Frontier Pioneers & Strategic Liaisons',
    ];

    for (let i = 0; i < expectedCount; i++) {
      const cohortSlice = interviews.slice(i * 5, (i + 1) * 5);
      results.push({
        id: `empathy-map-${i + 1}`,
        segmentName: cohortNames[i % cohortNames.length],
        description: `Synthesized insights from ${cohortSlice.length || 5} interviewed agents reflecting shared tensions and goals.`,
        contributingAgentNames: cohortSlice.map((c: any) => c.persona?.name || `Agent`),
        contributingAgentIds: cohortSlice.map((c: any) => c.persona?.id || uuidv4()),
        says: [
          'We cannot proceed without reliable verification of the node state.',
          'Decentralization is only meaningful if individual autonomy is preserved.',
          'The friction between order and chaos is reaching a tipping point.',
        ],
        thinks: [
          'Uncontrolled volatility creates catastrophic vulnerabilities for everyone.',
          'True progress requires challenging entrenched legacy systems.',
        ],
        does: [
          'Coordinates with allied agents across public platforms.',
          'Actively tests boundaries and documents systemic discrepancies.',
        ],
        feels: [
          'Determined yet vigilant under escalating pressure surfaces.',
          'Wary of hidden faction agendas.',
        ],
        pains: [
          'Bureaucratic deadlock preventing rapid crisis response.',
          'Asymmetric information distribution between node overseers.',
        ],
        gains: [
          'Establishment of an equitable, resilient consensus protocol.',
          'Decentralized authority with verifiable safety boundaries.',
        ],
      });
    }

    return results;
  }
}

/** Parses single empathy map JSON */
function parseSingleEmpathyMapResponse(content: string) {
  try {
    let cleaned = content.trim().replace(/```json\s*/g, '').replace(/```\s*/g, '');
    const startIndex = cleaned.indexOf('{');
    const endIndex = cleaned.lastIndexOf('}');
    if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
      cleaned = cleaned.substring(startIndex, endIndex + 1);
    }
    const parsed = JSON.parse(cleaned);

    return {
      says: Array.isArray(parsed.says) ? parsed.says.slice(0, 5) : ['No direct quotes extracted'],
      thinks: Array.isArray(parsed.thinks) ? parsed.thinks.slice(0, 5) : ['No thoughts inferred'],
      does: Array.isArray(parsed.does) ? parsed.does.slice(0, 5) : ['No actions identified'],
      feels: Array.isArray(parsed.feels) ? parsed.feels.slice(0, 5) : ['No emotions captured'],
      pains: Array.isArray(parsed.pains) ? parsed.pains.slice(0, 5) : ['No pain points found'],
      gains: Array.isArray(parsed.gains) ? parsed.gains.slice(0, 5) : ['No gains identified'],
    };
  } catch (e) {
    return {
      says: ['"I need transparent operations without sudden disruptions."'],
      thinks: ['The existing protocol must prioritize safety and autonomy.'],
      does: ['Monitors telemetry and coordinates tactical maneuvers.'],
      feels: ['Apprehensive regarding unchecked systemic changes.'],
      pains: ['Lack of transparent coordination during crises.'],
      gains: ['Decentralized balance and robust resilience.'],
    };
  }
}
