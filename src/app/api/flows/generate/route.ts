import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';
import { getValidUserId } from '../../../lib/auth';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'google/gemma-4-31b-it';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

async function callLLM(prompt: string, systemPrompt: string): Promise<string> {
  const response = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: OPENROUTER_MODEL,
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

function calculateConfidence(ctx: any) {
  const hasPersonas = ctx.personas && ctx.personas.length > 0;
  const hasStrategy = ctx.strategy;
  const hasClusters = ctx.clusters && ctx.clusters.length > 0;
  
  // Checking if empathy exists across any persona
  const hasEmpathy = ctx.personas && ctx.personas.some((p: any) => Object.keys(p.empathyMap || {}).length > 0);

  if (hasPersonas && hasStrategy && hasEmpathy && hasClusters) return "high";
  if (hasPersonas && hasStrategy) return "medium";
  return "low";
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { simulationId } = body;

    if (!simulationId) {
      return NextResponse.json({ error: 'simulationId is required' }, { status: 400 });
    }

    const userId = await getValidUserId();

    // ── Load simulation + clusters + personas + strategy ─────────────────────────────
    const simulation = await prisma.simulation.findUnique({
      where: { id: simulationId },
      include: {
        clusters: true,
        strategies: true,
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

    const personas = simulation.session?.personas || [];
    const clusters = simulation.clusters || [];
    const strategy = simulation.strategies?.[0] || null;

    const ctxData = { personas, clusters, strategy };
    const confidence = calculateConfidence(ctxData);

    const featureIdea =
      simulation.featureInput && typeof simulation.featureInput === 'object' && 'idea' in simulation.featureInput
        ? (simulation.featureInput as { idea: string }).idea
        : 'Unknown feature';

    const strategyContext = strategy ? `
=== STRATEGY ===
Problem: ${strategy.problemStatement}
Priorities: ${Array.isArray(strategy.priorities) ? strategy.priorities.join(', ') : ''}
` : '';

    const personasContext = personas.map(p => `Persona: ${p.name}\nGoals: ${JSON.stringify(p.goals)}\nEmpathy: ${JSON.stringify(p.empathyMap)}`).join('\n---\n');
    const clustersContext = clusters.map(c => `Segment: ${c.title}\nPatterns: ${JSON.stringify(c.keyPatterns)}`).join('\n---\n');

    const prompt = `
Feature / Product Idea: "${featureIdea}"

${strategyContext}

=== PERSONAS ===
${personasContext || 'No personas available.'}

=== USER SEGMENTS (CLUSTERS) ===
${clustersContext || 'No segments available.'}

Generate a logical user flow (journey-level).

CRITICAL: Include logical branching points. A branching point is a step that asks a question or checks a condition (e.g. "Is user logged in?", "Does user accept terms?", "Payment successful?").
The flow should be linear but contain these "diamond" decision steps.

Output:
- 1 user flow (journey-level, 6-10 steps)

Output MUST be strictly JSON:
{
  "user_flow": {
    "title": "User Journey",
    "description": "Logic-driven interaction flow",
    "steps": [
      "User lands on home page",
      "User clicks 'Get Started'",
      "Is user already registered?",
      "Enter email and password",
      "Login successful?",
      "Access dashboard"
    ]
  }
}
    `.trim();

    const rawResult = await callLLM(prompt, "You are an expert UX Architect. Return valid JSON only.");
    const parsed = extractJSON(rawResult) as { 
      user_flow: { title: string; description: string; steps: string[] }; 
    };

    if (!parsed.user_flow) {
      throw new Error("Invalid output format from LLM");
    }

    // Delete existing flows
    const deleteFilter = userId ? { simulationId, userId } : { simulationId };
    await prisma.userFlow.deleteMany({ where: deleteFilter });
    await prisma.taskFlow.deleteMany({ where: deleteFilter });

    // Save to DB
    const createdUserFlow = await prisma.userFlow.create({
      data: {
        simulationId,
        userId,
        title: parsed.user_flow.title || 'User Journey',
        description: parsed.user_flow.description || '',
        steps: parsed.user_flow.steps || [],
        confidence
      }
    });

    return NextResponse.json({
      userFlow: createdUserFlow,
      confidence
    });
  } catch (error) {
    console.error('[FLOWS_GENERATE]', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to generate flows';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
