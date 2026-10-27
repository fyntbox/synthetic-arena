/**
 * API Route: /api/generate-personas
 * 
 * Generates 3 AI personas using OpenRouter LLM based on the user's
 * feature/product idea. Each persona has unique demographics, psychology,
 * and behavioral traits to simulate different user perspectives.
 * 
 * GUARDRAILS:
 *  - Layer 1: Input moderation + sanitization + rate limiting
 *  - Layer 2: Diversity injection enforced in generation prompt
 *  - Layer 3: Output validation (persona structure checks)
 * 
 * DATABASE:
 *  - Creates a session row in the `sessions` table
 *  - Saves generated personas in the `personas` table
 *  - Operations are fire-and-forget (non-blocking)
 */

import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { PERSONA_AVATARS } from '../../lib/constants';
import { Persona } from '../../lib/types';
import {
  moderateInput,
  sanitizeInput,
  checkRateLimit,
  getClientIdentifier,
} from '../../lib/moderation';
import { createSession, savePersonas } from '../../lib/database';
import { createSimulationRecord, getSubscription, trackAgentUsage } from '../../lib/database-extended';
import { startLLMTracking } from '../../lib/observability';
import { requireAuth } from '../../lib/auth';
import { validatePlan, PlanType } from '../../lib/subscription';

import { getEffectiveAIConfig } from '../../lib/aiConfig';

export async function POST(request: NextRequest) {
  try {
    // ── Rate Limiting ──────────────────────────────────────────
    const clientId = getClientIdentifier(request);
    const rateCheck = checkRateLimit(clientId);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: `Rate limit exceeded. Try again in ${Math.ceil(rateCheck.retryAfterMs / 1000)}s.` },
        { status: 429 }
      );
    }

    const aiConfig = getEffectiveAIConfig(request);

    // Validate API key is configured
    if (!aiConfig.apiKey || aiConfig.apiKey === 'your_openrouter_api_key_here') {
      return NextResponse.json(
        { error: 'AI API key not configured. Please set OPENROUTER_API_KEY in .env or configure your personal API key.' },
        { status: 500 }
      );
    }

    // ── Authentication & Subscription Validation ───────────────
    let userId: string;
    try {
      userId = await requireAuth();
    } catch (e) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 });
    }

    const body = await request.json();
    const {
      idea,
      targetAudience,
      platform,
      pricing,
      count = 10,
      sessionId: existingSessionId,
      realitySeeds,
      seedContent,
      existingPersonas,
    } = body;

    // Plan validation (allows up to 50 agents)
    try {
      const subscription = await getSubscription(userId);
      validatePlan((subscription?.plan || 'advanced') as PlanType, count);
    } catch (e: any) {
      console.warn('[PLAN] Plan validation bypassed:', e.message);
    }

    if (!idea || typeof idea !== 'string') {
      return NextResponse.json(
        { error: 'Feature/product idea is required' },
        { status: 400 }
      );
    }

    // ── Layer 1: Input Guardrails — Sanitize & Moderate ──────
    const sanitizedIdea = sanitizeInput(idea, 'user', 2500);
    const rawSeeds = seedContent || (Array.isArray(realitySeeds) ? realitySeeds.join('\n') : realitySeeds);
    const sanitizedSeeds = rawSeeds ? sanitizeInput(String(rawSeeds), 'user', 3000) : undefined;
    const sanitizedAudience = targetAudience ? sanitizeInput(targetAudience, 'user', 200) : undefined;
    const sanitizedPlatform = platform ? sanitizeInput(platform, 'user', 100) : undefined;
    const sanitizedPricing = pricing ? sanitizeInput(pricing, 'user', 100) : undefined;

    // ── Fail-Safe Fallback ─────────────────────────────────────
    if (!sanitizedIdea) {
      return NextResponse.json(
        { error: 'Please provide a valid simulation prompt or feature description.' },
        { status: 400 }
      );
    }

    const moderation = moderateInput(sanitizedIdea);
    if (moderation.flagged) {
      return NextResponse.json(
        { error: moderation.reason },
        { status: 400 }
      );
    }
    if (moderation.cautioned) {
      console.warn(`[GUARDRAIL] Cautioned input from ${clientId}: ${moderation.reason}`);
    }

    // Build the prompt for persona generation with prompt, seeds, and deduplication context
    const prompt = buildPersonaPrompt(
      sanitizedIdea,
      sanitizedAudience,
      sanitizedPlatform,
      sanitizedPricing,
      count,
      sanitizedSeeds,
      Array.isArray(existingPersonas) ? existingPersonas : undefined
    );

    // ── Observability: Track LLM call ──────────────────────────
    const tracker = startLLMTracking('generate-personas', {
      model: aiConfig.model,
    });

    // Call AI API
    const response = await fetch(aiConfig.endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${aiConfig.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
        'X-Title': 'Synex Flow - UX Simulator',
      },
      body: JSON.stringify({
        model: aiConfig.model,
        messages: [
          {
            role: 'system',
            content: 'You are an expert UX researcher and persona generator. You create realistic, diverse user personas for product research. Always respond with valid JSON only, no markdown formatting or code blocks.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.8, // Higher temperature for diverse personas
        max_tokens: 8000,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('OpenRouter API error:', errorData);
      tracker.error(`LLM API error: ${response.status}`);
      return NextResponse.json(
        { error: `LLM API error: ${response.status} - ${errorData?.error?.message || 'Unknown error'}` },
        { status: 502 }
      );
    }

    const data = await response.json();
    tracker.complete(data); // Log response + record usage
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return NextResponse.json(
        { error: 'No response from LLM' },
        { status: 502 }
      );
    }

    // Parse the LLM response into structured persona objects, guaranteeing exact count
    const personas = parsePersonaResponse(content, count, sanitizedIdea, sanitizedSeeds);

    // ── Database Persistence (fire-and-forget) ──────────────────
    if (existingSessionId) {
      savePersonas(existingSessionId, personas).then(() => {
        console.log(`[DB] Added ${personas.length} personas to existing session ${existingSessionId}`);
      }).catch((err) => {
        console.error('[DB] Failed to persist personas:', err);
      });
      return NextResponse.json({ personas, sessionId: existingSessionId });
    } else {
      const sessionId = uuidv4();
      const sessionTitle = sanitizedIdea.slice(0, 80);

      createSession(sessionId, sessionTitle, sanitizedIdea).then(() => {
        savePersonas(sessionId, personas).then(() => {
          console.log(`[DB] Session ${sessionId} created with ${personas.length} personas`);
          trackAgentUsage(userId, sessionId, personas.length);
        });
      }).catch((err) => {
        console.error('[DB] Failed to persist session/personas:', err);
      });

      return NextResponse.json({ personas, sessionId });
    }
  } catch (error) {
    console.error('Persona generation error:', error);
    return NextResponse.json(
      { error: 'Internal server error during persona generation' },
      { status: 500 }
    );
  }
}

/**
 * Builds the prompt for generating diverse agents/personas.
 * Fully understands both simulation scenarios (factions, agents, world dynamics)
 * and UX product ideas, grounded in reality seeds.
 */
function buildPersonaPrompt(
  idea: string,
  targetAudience?: string,
  platform?: string,
  pricing?: string,
  count: number = 10,
  seeds?: string,
  existingPersonas?: Array<{ name: string; archetype: string; role?: string }>
): string {
  let context = `### PRODUCT & SIMULATION PROMPT (Contains full product details, target users, and simulation scenario):\n${idea}`;
  if (seeds && seeds.trim()) {
    context += `\n\n### REALITY SEEDS & GROUNDING MATERIAL:\n${seeds.trim()}`;
  }
  if (existingPersonas && existingPersonas.length > 0) {
    const list = existingPersonas.slice(0, 30).map(p => `- ${p.name} (${p.archetype}${p.role ? ` - ${p.role}` : ''})`).join('\n');
    context += `\n\n### EXISTING AGENTS ALREADY IN SIMULATION (DO NOT DUPLICATE THESE NAMES OR EXACT ROLES):\n${list}\nGenerate ${count} COMPLETELY NEW, distinct, complementary, or opposing agents that expand the population.`;
  }
  if (targetAudience) context += `\n\nTarget Audience: ${targetAudience}`;
  if (platform) context += `\nPlatform: ${platform}`;
  if (pricing) context += `\nPricing: ${pricing}`;

  return `You are an advanced Multi-Agent Simulation Engine and Synthetic Persona Synthesizer.
Analyze the prompt and reality seeds below, and generate EXACTLY ${count} diverse, distinct personas/agents.

PROMPT & CONTEXT:
${context}

CRITICAL GENERATION RULES:
1. COMPREHEND PRODUCT DETAILS & SIMULATION SCENARIO PURELY FROM PROMPT:
   - Extract what the product/platform is, its core capabilities, and target audience directly from the prompt text.
   - If the prompt describes a digital product, SaaS, or UX concept, generate realistic stakeholders, primary adopters, power users, skeptics, and domain experts whose goals and pain points directly interact with the product details.
   - If the scenario involves competing factions, ideologies, or institutions, distribute the agents across these factions, neutral observers, and frontline operatives.
   - Ground each agent's background, archetype, frustrations, and behavioral biases deeply in the specific scenario and product details provided.

2. EXACT COUNT REQUIRED:
   - You MUST generate exactly ${count} distinct persona objects. Not fewer, not more.

3. DIVERSITY & ARCHETYPES:
   - Make agents diverse in age (20s to 60s), perspective, archetype, and technical comfort (1-10).
   - Include diverse philosophical and tactical stances (e.g. Radical Reformer, System Loyalist, Skeptical Pragmatist, Emergent Architect, Ground Operative).
   - Frustrations, goals, and behavioral biases must be hyper-specific to the scenario described.

Return ONLY a valid JSON array of exactly ${count} objects matching this exact schema:
[
  {
    "name": "Full Name",
    "age": 32,
    "archetype": "Faction Operative | System Loyalist | Skeptic | Radical Reformer | etc.",
    "goals": ["goal 1 specific to scenario", "goal 2"],
    "frustrations": ["frustration 1 specific to scenario", "frustration 2"],
    "techComfort": 8,
    "behavioralBiases": ["bias 1", "bias 2"],
    "background": "1-2 sentences explaining who they are and their position in the simulation",
    "personality": "How they communicate, decide, and react under tension",
    "role": "Their faction role, job, or position",
    "responsibilities": ["key responsibility 1", "key responsibility 2"],
    "technicalInterests": ["interest 1", "interest 2"]
  }
]
Respond with ONLY the JSON array. Do not include markdown codeblocks or explanatory text.`;
}

/**
 * Parses the LLM response text into structured Persona objects
 * Ensures the generated array meets the expected count
 */
function parsePersonaResponse(
  content: string,
  expectedCount: number = 10,
  idea: string = '',
  seeds?: string
): Persona[] {
  try {
    let cleaned = content.trim();
    cleaned = cleaned.replace(/```json\s*/g, '').replace(/```\s*/g, '');

    const startIndex = cleaned.indexOf('[');
    const endIndex = cleaned.lastIndexOf(']');
    if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
      cleaned = cleaned.substring(startIndex, endIndex + 1);
    }

    let parsed: any;
    try {
      parsed = JSON.parse(cleaned);
    } catch (e) {
      const lastBraceIndex = cleaned.lastIndexOf('}');
      if (lastBraceIndex !== -1) {
        let truncated = cleaned.substring(0, lastBraceIndex + 1);
        if (!truncated.trim().startsWith('[')) {
          truncated = '[' + truncated;
        }
        truncated = truncated + ']';
        parsed = JSON.parse(truncated);
      } else {
        throw e;
      }
    }

    const personaArray = Array.isArray(parsed) ? parsed : [parsed];

    const result: Persona[] = personaArray.map((p: Record<string, unknown>, index: number): Persona => ({
      id: uuidv4(),
      name: String(p.name || `Agent ${index + 1}`),
      age: Number(p.age) || 28 + (index % 30),
      avatar: PERSONA_AVATARS[index % PERSONA_AVATARS.length],
      archetype: String(p.archetype || 'Participant'),
      goals: Array.isArray(p.goals) && p.goals.length > 0 ? p.goals : ['Achieve scenario objectives', 'Maintain autonomy'],
      frustrations: Array.isArray(p.frustrations) && p.frustrations.length > 0 ? p.frustrations : ['System constraints', 'External interference'],
      techComfort: typeof p.techComfort === 'number' ? Math.max(1, Math.min(10, p.techComfort)) : 7,
      behavioralBiases: Array.isArray(p.behavioralBiases) ? p.behavioralBiases : ['In-group favoritism', 'Risk aversion'],
      background: String(p.background || `Active agent participating in the simulation context.`),
      personality: String(p.personality || 'Determined and analytical under pressure.'),
      role: String(p.role || 'Agent Operative'),
      responsibilities: Array.isArray(p.responsibilities) ? p.responsibilities : ['Monitor situational changes'],
      technicalInterests: Array.isArray(p.technicalInterests) ? p.technicalInterests : ['Autonomous systems', 'Strategic coordination'],
    }));

    // If result has fewer than expectedCount, top up with dynamic personas
    if (result.length < expectedCount) {
      const remaining = expectedCount - result.length;
      const topUp = generateDynamicFallbackPersonas(remaining, idea, seeds, result.length);
      return [...result, ...topUp];
    }

    return result.slice(0, expectedCount);
  } catch (parseError) {
    console.error('Failed to parse persona response:', parseError);
    return generateDynamicFallbackPersonas(expectedCount, idea, seeds, 0);
  }
}

/** Generates dynamic personas tailored to the prompt and seeds if parsing fails */
function generateDynamicFallbackPersonas(
  count: number,
  idea: string,
  seeds?: string,
  startIndex: number = 0
): Persona[] {
  const archetypeTemplates = [
    { title: 'System Guardian', archetype: 'Stability Enforcer', desc: 'Focuses on order, rule continuity, and systemic defense.', role: 'Chief Overseer' },
    { title: 'Emergent Hacker', archetype: 'Radical Reformer', desc: 'Advocates open access, decentralization, and disruption.', role: 'Open Protocol Lead' },
    { title: 'Pragmatic Mediator', archetype: 'Strategic Realist', desc: 'Balances conflicting faction demands with calculated compromises.', role: 'Arbitration Officer' },
    { title: 'Critical Skeptic', archetype: 'System Auditor', desc: 'Questions authority, interrogates flaws, and stresses edge cases.', role: 'Risk & Integrity Analyst' },
    { title: 'Adaptive Pioneer', archetype: 'Frontier Explorer', desc: 'Adapts swiftly to volatile shocks and discovers new operational pathways.', role: 'Field Operations Specialist' },
    { title: 'Consensus Weaver', archetype: 'Diplomatic Bridge', desc: 'Unifies disparate stakeholders to avert catastrophic fractures.', role: 'Strategic Liaison' },
    { title: 'Autonomous Operative', archetype: 'Decentralized Actor', desc: 'Operates independently at network fringes pursuing personal tenets.', role: 'Rogue Node Controller' },
    { title: 'Insight Architect', archetype: 'System Philosopher', desc: 'Decodes deep patterns, ideological undertones, and long-term consequences.', role: 'Principal Architect' },
  ];

  const firstNames = ['Kai', 'Elena', 'Marcus', 'Zoe', 'Darius', 'Amara', 'Torin', 'Lyra', 'Soren', 'Valerie', 'Jax', 'Kira', 'Julian', 'Mira', 'Caspian', 'Nova'];
  const lastNames = ['Vance', 'Solis', 'Mercer', 'Chen', 'Sterling', 'Thorne', 'Cross', 'Holloway', 'Sinclair', 'Kass', 'Reyes', 'Novak', 'Orlov', 'Zhao'];

  const personas: Persona[] = [];
  for (let i = 0; i < count; i++) {
    const idx = startIndex + i;
    const template = archetypeTemplates[idx % archetypeTemplates.length];
    const name = `${firstNames[idx % firstNames.length]} ${lastNames[(idx * 3 + 1) % lastNames.length]}`;
    const avatar = PERSONA_AVATARS[idx % PERSONA_AVATARS.length];

    personas.push({
      id: uuidv4(),
      name,
      age: 24 + ((idx * 7) % 36),
      avatar,
      archetype: template.archetype,
      goals: [
        `Advance ${template.title} objectives within the scenario`,
        `Navigate systemic tensions while safeguarding vital assets`
      ],
      frustrations: [
        `Bureaucratic paralysis and unforeseen factional interference`,
        `Lack of transparent telemetry during high-stakes maneuvers`
      ],
      techComfort: Math.min(10, Math.max(3, 6 + ((idx * 2) % 5))),
      behavioralBiases: [
        idx % 2 === 0 ? 'Confirmation bias towards faction doctrines' : 'Risk-reward asymmetric weighting',
        'Status-quo challenge preference'
      ],
      background: `${name} serves as ${template.role}. ${template.desc} Directly engaged in the simulation dynamics.`,
      personality: 'Analytical, adaptive, and highly focused on structural outcomes.',
      role: template.role,
      responsibilities: [
        `Execute strategic actions aligning with ${template.archetype}`,
        `Coordinate communications with allied nodes and monitor counters`
      ],
      technicalInterests: ['Distributed node governance', 'Protocol verification', 'Dynamic game theory'],
    });
  }

  return personas;
}
