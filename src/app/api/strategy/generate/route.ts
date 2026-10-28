import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';
import { getEffectiveAIConfig, AIResolvedConfig } from '../../../lib/aiConfig';
import { sanitizeErrorMessage } from '../../../lib/errors';

let currentRequestConfig: AIResolvedConfig | null = null;

async function callLLM(prompt: string, systemPrompt: string, reqConfig?: AIResolvedConfig): Promise<string> {
  const aiConfig = reqConfig || currentRequestConfig || getEffectiveAIConfig();
  const apiKey = aiConfig.apiKey;
  const model = aiConfig.model;
  const url = aiConfig.endpoint;

  const headers: Record<string, string> = {
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };
  if (aiConfig.provider === 'openrouter') {
    headers['HTTP-Referer'] = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    headers['X-Title'] = 'Synex Flow';
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ],
      temperature: 0.4,
      max_tokens: 4000,
    }),
  });

  if (!response.ok) {
    throw new Error(`LLM API error: ${response.status}`);
  }

  const data = await response.json();
  const raw = data.choices?.[0]?.message?.content || '';
  return raw.trim().replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
}

function extractJSON(text: string): unknown {
  // Try to find the outermost JSON object or array
  const firstBrace = text.indexOf('{');
  const firstBracket = text.indexOf('[');
  let start = -1;
  let end = -1;

  if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
    start = firstBrace;
    end = text.lastIndexOf('}');
  } else if (firstBracket !== -1) {
    start = firstBracket;
    end = text.lastIndexOf(']');
  }

  if (start !== -1 && end > start) {
    return JSON.parse(text.substring(start, end + 1));
  }
  return JSON.parse(text);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { simulationId } = body;
    currentRequestConfig = getEffectiveAIConfig(request, body);

    if (!simulationId) {
      return NextResponse.json({ error: 'simulationId is required' }, { status: 400 });
    }

    // ── Load simulation + clusters + personas ─────────────────────────────
    const simulation = await prisma.simulation.findUnique({
      where: { id: simulationId },
      include: {
        clusters: {
          include: { quotes: true },
        },
        session: {
          include: {
            personas: { where: { status: { not: 'deleted' } } },
          },
        },
      },
    });

    if (!simulation) {
      return NextResponse.json({ error: 'Simulation not found' }, { status: 404 });
    }

    if (simulation.clusters.length === 0) {
      return NextResponse.json(
        { error: 'No user segments found. Please generate User Segments before running Strategy.' },
        { status: 400 },
      );
    }

    const featureIdea =
      simulation.featureInput && typeof simulation.featureInput === 'object' && 'idea' in simulation.featureInput
        ? (simulation.featureInput as { idea: string }).idea
        : 'Unknown feature';

    // Build concise context strings
    const clusterSummary = simulation.clusters
      .map(
        (c) =>
          `Segment: "${c.title}"\nSummary: ${c.summary}\nKey Patterns: ${(c.keyPatterns as string[]).join(', ')}\nConflicts: ${(c.conflicts as string[]).join(', ')}\nQuotes: ${c.quotes.map((q) => `"${q.quote}"`).join('; ')}`,
      )
      .join('\n\n---\n\n');

    const synthesizedPersonas = simulation.session?.personas.filter(
      (p) => p.role === 'Synthesized Persona',
    );
    const personaSummary = (synthesizedPersonas || [])
      .map(
        (p) =>
          `Persona: ${p.name} (${p.archetype})\nGoals: ${(p.goals as string[]).join(', ')}\nFrustrations: ${(p.frustrations as string[]).join(', ')}\nBackground: ${p.background}`,
      )
      .join('\n\n---\n\n');

    const context = `
Feature / Product Idea: "${featureIdea}"

=== USER SEGMENTS (from simulation) ===
${clusterSummary}

=== SYNTHESIZED PERSONAS ===
${personaSummary || 'No synthesized personas yet.'}
`.trim();

    // ── Delete any existing strategy for this simulation ──────────────────
    await prisma.strategy.deleteMany({ where: { simulationId } });

    // ── Step 1: Problem Statement + Title ────────────────────────────────
    const problemPrompt = `${context}

Based on the user segments and personas above, generate:
1. A concise, powerful problem statement (2–3 sentences). Focus strictly on user pain — not the solution.
2. A short strategy title (4–7 words).

Respond ONLY with JSON:
{
  "title": "...",
  "problem_statement": "..."
}`;

    const problemRaw = await callLLM(
      problemPrompt,
      'You are a senior UX strategist. Be specific, avoid generic phrases. Respond ONLY with valid JSON.',
    );
    const problemData = extractJSON(problemRaw) as { title: string; problem_statement: string };

    // ── Step 2: Goals ─────────────────────────────────────────────────────
    const goalsPrompt = `${context}

Generate user goals and business goals for this product. Ground every goal in the segment data above.
- Max 5 user goals
- Max 5 business goals
- Be specific, not generic

Respond ONLY with JSON:
{
  "user_goals": ["...", "..."],
  "business_goals": ["...", "..."]
}`;

    const goalsRaw = await callLLM(
      goalsPrompt,
      'You are a senior UX strategist. Be specific, avoid generic phrases. Respond ONLY with valid JSON.',
    );
    const goalsData = extractJSON(goalsRaw) as { user_goals: string[]; business_goals: string[] };

    // ── Step 3: Opportunities ─────────────────────────────────────────────
    const opportunitiesPrompt = `${context}

Problem Statement: ${problemData.problem_statement}

From the user pain points above, identify 4–6 concrete product opportunities.
Each opportunity should be actionable and map to a specific user behavior or frustration in the data.
Avoid generic suggestions.

Respond ONLY with a JSON array of strings:
["Opportunity 1", "Opportunity 2", ...]`;

    const opportunitiesRaw = await callLLM(
      opportunitiesPrompt,
      'You are a senior product strategist. Be specific. Respond ONLY with valid JSON.',
    );
    const opportunitiesData = extractJSON(opportunitiesRaw) as string[];

    // ── Step 4: Brainstormed Ideas ────────────────────────────────────────
    const ideasPrompt = `${context}

Problem Statement: ${problemData.problem_statement}
Opportunities: ${Array.isArray(opportunitiesData) ? opportunitiesData.join('; ') : ''}

Generate 6–8 solution ideas. Each idea must:
- Map directly to a user pain point or segment behavior
- Be constrained by real user context (NOT generic startup ideas)
- Have a clear title and a 1–2 sentence description

Respond ONLY with JSON:
[
  { "title": "...", "description": "..." },
  ...
]`;

    const ideasRaw = await callLLM(
      ideasPrompt,
      'You are a creative product designer and UX strategist. Be specific. Respond ONLY with valid JSON.',
    );
    const ideasData = extractJSON(ideasRaw) as Array<{ title: string; description: string }>;

    // ── Step 5: Design Strategy ───────────────────────────────────────────
    const strategyPrompt = `${context}

Problem Statement: ${problemData.problem_statement}
Ideas: ${Array.isArray(ideasData) ? ideasData.map((i) => i.title).join(', ') : ''}

Generate a design strategy:
- 3–5 design principles (guiding philosophy)
- 3–5 priorities (what to tackle first, ranked by impact)

Respond ONLY with JSON:
{
  "principles": ["...", "..."],
  "priorities": ["...", "..."]
}`;

    const strategyRaw = await callLLM(
      strategyPrompt,
      'You are a principal UX strategist. Be specific. Respond ONLY with valid JSON.',
    );
    const strategyDesignData = extractJSON(strategyRaw) as { principles: string[]; priorities: string[] };

    // ── Wake DB connection ────────────────────────────────────────────────
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (e) {
      console.warn('DB wakeup failed, proceeding:', e);
    }

    // ── Persist to DB ─────────────────────────────────────────────────────
    const strategy = await prisma.strategy.create({
      data: {
        simulationId,
        title: problemData.title || 'Product Strategy',
        problemStatement: problemData.problem_statement,
        priorities: Array.isArray(strategyDesignData.priorities) ? strategyDesignData.priorities : [],
        goals: {
          create: [
            ...(Array.isArray(goalsData.user_goals) ? goalsData.user_goals : []).map((c: string) => ({
              type: 'user',
              content: c,
            })),
            ...(Array.isArray(goalsData.business_goals) ? goalsData.business_goals : []).map((c: string) => ({
              type: 'business',
              content: c,
            })),
          ],
        },
        opportunities: {
          create: (Array.isArray(opportunitiesData) ? opportunitiesData : []).map((content: string) => ({ content })),
        },
        ideas: {
          create: (Array.isArray(ideasData) ? ideasData.slice(0, 8) : []).map((idea) => ({
            title: idea.title,
            description: idea.description,
          })),
        },
        principles: {
          create: (Array.isArray(strategyDesignData.principles) ? strategyDesignData.principles : []).map(
            (content: string) => ({ content }),
          ),
        },
      },
      include: {
        goals: true,
        opportunities: true,
        ideas: true,
        principles: true,
      },
    });

    return NextResponse.json({ strategy });
  } catch (error) {
    console.error('[STRATEGY_GENERATE]', error);
    return NextResponse.json({ error: sanitizeErrorMessage(error, 'Failed to generate strategy') }, { status: 500 });
  }
}
