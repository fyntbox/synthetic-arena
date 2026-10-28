import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';
import { getValidUserId } from '../../../lib/auth';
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

function extractJSON(text: string): any {
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('No JSON object found in response');
  }
  const slice = text.substring(firstBrace, lastBrace + 1);
  try {
    return JSON.parse(slice);
  } catch {
    const sanitized = slice
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/(?<!\\)\n/g, '\\n')
      .replace(/(?<!\\)\r/g, '')
      .replace(/(?<!\\)\t/g, '\\t');
    return JSON.parse(sanitized);
  }
}

function calculateConfidence(ctx: any) {
  const hasPersonas = ctx.personas && ctx.personas.length > 0;
  const hasStrategy = ctx.strategy;
  const hasClusters = ctx.clusters && ctx.clusters.length > 0;
  const hasEmpathy = ctx.personas && ctx.personas.some((p: any) => Object.keys(p.empathyMap || {}).length > 0);

  if (hasPersonas && hasStrategy && hasEmpathy && hasClusters) return "high";
  if (hasPersonas && hasStrategy) return "medium";
  return "low";
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { simulationId } = body;
    currentRequestConfig = getEffectiveAIConfig(request, body);

    if (!simulationId) {
      return NextResponse.json({ error: 'simulationId is required' }, { status: 400 });
    }

    const userId = await getValidUserId();

    // ── Load simulation + clusters + personas + full strategy details ────────
    const simulation = await prisma.simulation.findUnique({
      where: { id: simulationId },
      include: {
        clusters: true,
        strategies: {
          include: {
            goals: true,
            ideas: true,
            principles: true,
            opportunities: true,
          },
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

    const personas = simulation.session?.personas || [];
    const clusters = simulation.clusters || [];
    const strategy = simulation.strategies?.[0] || null;

    if (!strategy) {
      return NextResponse.json(
        { error: 'Prerequisites missing: Problem & Strategy must be generated before User Flows can be created.' },
        { status: 400 }
      );
    }

    const ctxData = { personas, clusters, strategy };
    const confidence = calculateConfidence(ctxData);

    const featureIdea =
      simulation.featureInput && typeof simulation.featureInput === 'object' && 'idea' in simulation.featureInput
        ? (simulation.featureInput as { idea: string }).idea
        : 'Target Product';

    // Comprehensive Problem & Strategy Context
    const strategyContext = strategy
      ? `
=== PROBLEM & STRATEGY DEFINITION ===
Title: ${strategy.title}
Problem Statement: ${strategy.problemStatement}
Design Priorities: ${Array.isArray(strategy.priorities) ? strategy.priorities.join(', ') : 'N/A'}
User Goals: ${(strategy.goals || []).filter((g: any) => g.type === 'user').map((g: any) => g.content).join('; ') || 'N/A'}
Business Goals: ${(strategy.goals || []).filter((g: any) => g.type === 'business').map((g: any) => g.content).join('; ') || 'N/A'}
Strategic Solution Ideas: ${(strategy.ideas || []).map((i: any) => `${i.title}: ${i.description}`).join('; ') || 'N/A'}
Guiding Principles: ${(strategy.principles || []).map((p: any) => p.content).join('; ') || 'N/A'}
`
      : '';

    // Rich Persona Context (Roles, Frustrations, Goals)
    const personasContext = personas
      .map(
        (p: any) => `
- Persona: ${p.name} (${p.archetype} - ${p.role || 'Primary User'})
  Background: ${p.background || 'Domain expert'}
  Key Frustrations: ${(p.frustrations || []).join(', ')}
  Primary Goals: ${(p.goals || []).join(', ')}
  Tech Comfort: ${p.techComfort || 7}/10
`
      )
      .join('\n');

    const systemPrompt = `You are a Principal UX Systems Architect.
Your task is to analyze the product idea, target persona profiles, and the Problem & Strategy definition to create an authentic, journey-level UX User Flow.

CRITICAL ARCHITECTURAL RULES:
1. FOCUS ON THE REAL PRODUCT SCENARIO: The flow MUST represent the primary persona completing their core goal within the SPECIFIC PRODUCT FEATURE ("${featureIdea}"). It must directly address the pain points and strategic solutions outlined in the Strategy.
2. DO NOT GENERATE GENERIC ONBOARDING/AUTH FLOWS: Do NOT output generic "User lands on homepage -> User registers -> User enters password" steps unless authentication is the explicit product. Focus on the core value moment, decision points, and task execution.
3. DECISION POINTS: Include 1 to 2 realistic decision points formatted with a question mark (e.g., "System check: Are parameters within threshold?", "User decision: Select automated recommendation?").
4. MEANINGFUL PROGRESSION: Generate 6 to 9 sequential steps tracing the end-to-end journey from initial trigger to value delivery.
5. STRICT JSON OUTPUT ONLY.`;

    const prompt = `
PRODUCT / FEATURE IDEA:
"${featureIdea}"

${strategyContext}

${personasContext ? `=== TARGET PERSONAS ===\n${personasContext}` : ''}

Generate a logical UX user flow tailored to this product and persona.

Output strictly valid JSON:
{
  "user_flow": {
    "title": "Specific Flow Title (e.g. Telemetry Anomaly Evaluation & Automated Remediation)",
    "description": "1-2 sentence overview of how this flow resolves the user's core problem using the strategic solution",
    "steps": [
      "User receives automated event alert on their dashboard",
      "User inspects contextual data and recommended resolution options",
      "Decision: Are criteria requirements satisfied for automated dispatch?",
      "User configures operational parameters and initiates workflow",
      "System validates execution rules and confirms security checks?",
      "System deploys action, updates status monitor, and logs compliance audit record"
    ]
  }
}
    `.trim();

    const rawResult = await callLLM(prompt, systemPrompt);
    const parsed = extractJSON(rawResult) as { 
      user_flow: { title: string; description: string; steps: string[] }; 
    };

    if (!parsed.user_flow || !Array.isArray(parsed.user_flow.steps)) {
      throw new Error("Invalid output format from LLM");
    }

    // Delete existing flows for this simulation
    await prisma.userFlow.deleteMany({ where: { simulationId } });
    await prisma.taskFlow.deleteMany({ where: { simulationId } });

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
    return NextResponse.json({ error: sanitizeErrorMessage(error, 'Failed to generate flows') }, { status: 500 });
  }
}
