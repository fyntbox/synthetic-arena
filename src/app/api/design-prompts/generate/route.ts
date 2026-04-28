import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.1-8b-instruct:free';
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
      temperature: 0.5,
      max_tokens: 100000,
    }),
  });

  if (!response.ok) throw new Error(`LLM API error: ${response.status}`);
  const data = await response.json();
  const raw = data.choices?.[0]?.message?.content || '';
  return raw.trim().replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
}

function extractJSON(text: string): unknown {
  const firstBrace = text.indexOf('{');
  const firstBracket = text.indexOf('[');
  let start = -1, end = -1;
  if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
    start = firstBrace; end = text.lastIndexOf('}');
  } else if (firstBracket !== -1) {
    start = firstBracket; end = text.lastIndexOf(']');
  }
  if (start !== -1 && end > start) return JSON.parse(text.substring(start, end + 1));
  return JSON.parse(text);
}

/** Safely convert any LLM-returned value (string OR nested object) to a flat string */
function safeStr(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (typeof val === 'object') {
    return Object.entries(val as Record<string, unknown>)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');
  }
  return String(val);
}


export async function POST(request: NextRequest) {
  try {
    const { simulationId } = await request.json();
    if (!simulationId) return NextResponse.json({ error: 'simulationId required' }, { status: 400 });

    // ── Gather all context ──────────────────────────────────────────────────
    const simulation = await prisma.simulation.findUnique({
      where: { id: simulationId },
      include: {
        iaNodes: true,
        userFlows: { orderBy: { createdAt: 'desc' }, take: 1 },
        strategies: {
          include: { goals: true, opportunities: true, ideas: true },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        session: {
          include: {
            personas: { where: { role: 'Synthesized Persona', status: { not: 'deleted' } } },
          },
        },
      },
    });

    if (!simulation) return NextResponse.json({ error: 'Simulation not found' }, { status: 404 });

    const iaNodes = simulation.iaNodes;
    if (iaNodes.length === 0) {
      return NextResponse.json(
        { error: 'No IA nodes found. Please generate the Information Architecture first.' },
        { status: 400 }
      );
    }

    const strategy = simulation.strategies[0];
    const userFlow = simulation.userFlows[0];
    const personas = simulation.session?.personas ?? [];
    const featureIdea =
      simulation.featureInput && typeof simulation.featureInput === 'object' && 'idea' in simulation.featureInput
        ? (simulation.featureInput as { idea: string }).idea
        : 'Unknown product';

    const screenNames = iaNodes.map((n: { label: string }) => n.label);

    const personaContext = personas
      .slice(0, 3)
      .map((p: { name: string; archetype: string; goals: unknown; frustrations: unknown }) =>
        `- ${p.name} (${p.archetype}): Goals → ${(p.goals as string[]).slice(0, 2).join(', ')}. Frustrations → ${(p.frustrations as string[]).slice(0, 2).join(', ')}.`
      ).join('\n') || 'No synthesized personas.';

    const strategyContext = strategy
      ? `Problem: ${strategy.problemStatement}\nUser Goals: ${strategy.goals.filter((g: { type: string }) => g.type === 'user').map((g: { content: string }) => g.content).slice(0, 3).join(' | ')}\nOpportunities: ${strategy.opportunities.map((o: { content: string }) => o.content).slice(0, 3).join(' | ')}\nKey Ideas: ${strategy.ideas.slice(0, 3).map((i: { title: string }) => i.title).join(', ')}`
      : 'No strategy available.';

    const userFlowContext = userFlow
      ? `Flow: ${userFlow.title} → ${(userFlow.steps as string[]).slice(0, 6).join(' → ')}`
      : 'No user flow.';

    // ── Single LLM call for the full design brief ───────────────────────────
    const promptText = `
You are a senior UI/UX designer creating a comprehensive design brief for an AI product design tool (Google Stitch, Figma AI, or v0).

Product: "${featureIdea}"

Personas:
${personaContext}

Strategy:
${strategyContext}

User Flow:
${userFlowContext}

IA Screens (all screens that need to be designed):
${screenNames.map((s, i) => `${i + 1}. ${s}`).join('\n')}

Generate ONE comprehensive design prompt that covers the entire product UI — all ${screenNames.length} screens together.

Requirements:
- Open with a 2-3 sentence product overview referencing the personas and strategy
- For each screen, write a specific design instruction (1-2 sentences max per screen). You MUST generate exactly ${screenNames.length} screen instructions in the "screens" array, matching exactly the names of the screens listed above. Do not invent new screens or leave any out.
- Include global design style: typography, color palette, spacing system, component style
- End with a single "Final Prompt" section that is fully copy-pasteable into Figma AI, Google Stitch, or v0

Respond ONLY with valid JSON:
{
  "overview": "...",
  "global_style": {
    "typography": "...",
    "colors": "...",
    "spacing": "...",
    "component_style": "..."
  },
  "screens": [
    { "name": "Screen Name", "instruction": "..." }
  ],
  "final_prompt": "Full copyable prompt here..."
}
`.trim();

    const raw = await callLLM(
      promptText,
      'You are a senior UI/UX designer. Be specific and actionable. Avoid generic outputs. Respond ONLY with valid JSON.'
    );

    const parsed = extractJSON(raw) as {
      overview: string;
      global_style: { typography: string; colors: string; spacing: string; component_style: string };
      screens: Array<{ name: string; instruction: string }>;
      final_prompt: string;
    };

    // ── Enforce 1:1 screen mapping (prevent LLM hallucinating extra screens) ──
    if (Array.isArray(parsed.screens) && Array.isArray(screenNames)) {
      parsed.screens = screenNames.map((name: string) => {
        const match = parsed.screens.find(
          (s) => s.name && (s.name.toLowerCase().includes(name.toLowerCase()) || name.toLowerCase().includes(s.name.toLowerCase()))
        );
        return {
          name,
          instruction: match?.instruction || `Design the ${name} interface according to the global design system.`,
        };
      });
    }

    // ── Build comprehensive final_prompt from all sections ─────────────────
    const comprehensiveFinalPrompt = [
      `# Product Design Brief — ${featureIdea}`,
      ``,
      `## 📋 Product Overview`,
      safeStr(parsed.overview),
      ``,
      `## 🎨 Global Design Style`,
      `Typography: ${safeStr(parsed.global_style?.typography)}`,
      `Colors: ${safeStr(parsed.global_style?.colors)}`,
      `Spacing: ${safeStr(parsed.global_style?.spacing)}`,
      `Components: ${safeStr(parsed.global_style?.component_style)}`,
      ``,
      `## 🖥 Screen Instructions`,
      ...(Array.isArray(parsed.screens)
        ? parsed.screens.map((s, i) => `${i + 1}. ${s.name}: ${s.instruction}`)
        : []),
      ``,
      `## ✨ Final Prompt (paste into Stitch / Figma AI / v0)`,
      safeStr(parsed.final_prompt),
    ].join('\n');

    // ── Delete old and save new ─────────────────────────────────────────────
    await prisma.designPrompt.deleteMany({ where: { simulationId } });

    const saved = await prisma.designPrompt.create({
      data: {
        simulationId,
        screenName: 'Full Product Brief',
        context: safeStr(parsed.overview),
        userGoal: safeStr(parsed.global_style?.typography),
        layout: Array.isArray(parsed.screens) ? parsed.screens.map((s: { name: string }) => s.name) : [],
        components: [],
        interactions: Array.isArray(parsed.screens) ? parsed.screens.map((s: { instruction: string }) => s.instruction) : [],
        designStyle: `${safeStr(parsed.global_style?.colors)} | ${safeStr(parsed.global_style?.component_style)}`,
        finalPrompt: comprehensiveFinalPrompt,
        metadata: {
          overview: parsed.overview,
          global_style: parsed.global_style,
          screens: parsed.screens,
          screenCount: screenNames.length,
        },
      },
    });

    return NextResponse.json({ prompt: saved, parsed });
  } catch (error) {
    console.error('[DESIGN_PROMPTS_GENERATE]', error);
    return NextResponse.json({ error: 'Failed to generate design prompts' }, { status: 500 });
  }
}
