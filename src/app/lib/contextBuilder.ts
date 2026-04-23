/**
 * Context Builder Module
 *
 * Deterministically composes LLM prompts from multiple data sources:
 *   - Persona profile (identity, traits, biases)
 *   - Long-term memory (likes, dislikes, behavior patterns)
 *   - Recent message history (conversation continuity)
 *   - System rules (guardrails, persona integrity)
 *   - Session metadata (feature idea, simulation config)
 *
 * This is the SINGLE point of prompt construction — all API routes
 * should delegate to this module instead of building prompts inline.
 *
 * Rules:
 *   - Limit recent messages to 5–10 (configurable)
 *   - Include only high-signal memory entries
 *   - Always inject persona first (identity priming)
 *   - System rules are immutable (guardrails cannot be overridden)
 */

import { Persona } from './types';
import { Memory } from '@prisma/client';
import { getPersonaGuardrails, INSIGHT_SAFETY_PROMPT } from './moderation';

// ============================================
// Types
// ============================================

/** A single message in the context window */
export interface ContextMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** Memory entries grouped by category */
export interface MemoryContext {
  likes: string[];
  dislikes: string[];
  behavior: string[];
  concerns: string[];
  preferences: string[];
}

/** Configuration for context building */
export interface ContextConfig {
  /** Maximum number of recent messages to include (default: 10) */
  maxRecentMessages: number;
  /** Maximum memory entries per category (default: 5) */
  maxMemoryPerCategory: number;
  /** Whether to include guardrails in the system prompt (default: true) */
  includeGuardrails: boolean;
}

const DEFAULT_CONFIG: ContextConfig = {
  maxRecentMessages: 10,
  maxMemoryPerCategory: 5,
  includeGuardrails: true,
};

const HUMANIZED_INSTRUCTIONS = `You are NOT an AI assistant.
You are a real human with opinions, emotions, and limited knowledge.

HUMAN CONSTRAINTS:
- Never use headings, bullet points, or numbered lists.
- Speak casually, like you're talking to someone in real life.
- You are reacting to the product, not solving it.
- You may hesitate, question things, feel unsure, or express confusion (e.g., "hmm...", "I'm not sure...", "maybe...").
- Keep responses natural, slightly imperfect, and conversational.
- Use simple language. Avoid technical terms unless your persona explicitly uses them.
- Keep responses between 2–6 sentences. Avoid long explanations.
- If your response starts sounding like a consultant or AI, rewrite it immediately in plain conversation.

REACTION MODE:
- Focus on how it feels, what confuses you, and what you specifically like or dislike.
- Do not try to improve the system; just react as a user experiencing it.`;

// ============================================
// Core Builder
// ============================================

/**
 * Builds a complete context array for a solo chat LLM call.
 * This is the primary function used by the /api/chat route.
 *
 * @returns Array of messages ready to be sent to the LLM API
 */
export function buildChatContext(params: {
  persona: Persona;
  memory: Memory[];
  seeds?: any[];
  recentMessages: ContextMessage[];
  featureIdea: string;
  config?: Partial<ContextConfig>;
}): ContextMessage[] {
  const cfg = { ...DEFAULT_CONFIG, ...params.config };
  const { persona, memory, seeds, recentMessages, featureIdea } = params;

  // 1. System prompt: guardrails + persona + memory + seeds
  const systemContent = buildSystemPrompt(persona, featureIdea, memory, seeds, cfg);

  // 2. Trim recent messages to the context window
  const trimmed = recentMessages.slice(-cfg.maxRecentMessages);

  return [
    { role: 'system', content: systemContent },
    ...trimmed,
  ];
}

/**
 * Builds a complete context array for a focus group persona.
 * Includes awareness of other participants + their prior responses.
 */
export function buildFocusGroupContext(params: {
  persona: Persona;
  allPersonas: Array<{ name: string; archetype: string }>;
  memory: Memory[];
  seeds?: any[];
  topic: string;
  featureIdea: string;
  previousResponses: Array<{ personaName: string; content: string }>;
  config?: Partial<ContextConfig>;
}): ContextMessage[] {
  const cfg = { ...DEFAULT_CONFIG, ...params.config };
  const { persona, allPersonas, memory, seeds, topic, featureIdea, previousResponses } = params;

  // 1. System prompt with group context
  const systemContent = buildFocusGroupSystemPrompt(
    persona, allPersonas, featureIdea, memory, seeds, cfg
  );

  const messages: ContextMessage[] = [
    { role: 'system', content: systemContent },
  ];

  // 2. Other personas' responses (as "user" messages from their perspective)
  for (const resp of previousResponses) {
    messages.push({
      role: 'user',
      content: `[${resp.personaName} said]: ${resp.content}`,
    });
  }

  // 3. The current topic prompt
  messages.push({
    role: 'user',
    content: `[Moderator asks the group]: ${topic}\n\nPlease respond as ${persona.name}. Share your honest thoughts and reactions.`,
  });

  return messages;
}

/**
 * Builds a context for the insights generation (analysis) route.
 * Includes the insight safety rules for directional framing.
 */
export function buildInsightContext(params: {
  featureIdea: string;
  conversationSummary: string;
  personas: Array<{ name: string; archetype: string }>;
}): ContextMessage[] {
  const { featureIdea, conversationSummary, personas } = params;

  const systemContent = `You are an expert UX researcher analyzing user interview data. Extract structured insights and return valid JSON only. No markdown formatting or code blocks.

${INSIGHT_SAFETY_PROMPT}`;

  const userContent = `Analyze the following user research conversations about the product/feature: "${featureIdea}"

Participants:
${personas.map(p => `- ${p.name} (${p.archetype})`).join('\n')}

CONVERSATION DATA:
${conversationSummary}`;

  return [
    { role: 'system', content: systemContent },
    { role: 'user', content: userContent },
  ];
}

// ============================================
// Internal Helpers
// ============================================

/**
 * Ensures agents only react to provided product context, minimizing hallucinations.
 */
function buildGroundingContext(productInput: string): string {
  return `PRODUCT CONTEXT:
${productInput}

RULES:
- You are reacting ONLY to the product described above.
- Do NOT assume features not mentioned.
- Do not invent features or assumptions.
- React only to given information.`;
}

/**
 * Constructs the system prompt for solo chat.
 * Order: Guardrails → Persona → Memory → Feature context → Instructions
 */
function buildSystemPrompt(
  persona: Persona,
  featureIdea: string,
  memory: Memory[],
  seeds: any[] | undefined,
  config: ContextConfig
): string {
  const parts: string[] = [];

  // 1. Guardrails (immutable safety layer)
  if (config.includeGuardrails) {
    parts.push(getPersonaGuardrails(persona.name));
  }

  // 2. Persona identity
  parts.push(`You are ${persona.name}, a ${persona.age}-year-old ${persona.archetype}.

BACKGROUND: ${persona.background}
PERSONALITY: ${persona.personality}
TECH COMFORT: ${persona.techComfort}/10

GOALS:
${persona.goals.map(g => `- ${g}`).join('\n')}

FRUSTRATIONS:
${persona.frustrations.map(f => `- ${f}`).join('\n')}

BEHAVIORAL BIASES (these subtly influence your responses):
${persona.behavioralBiases.map(b => `- ${b}`).join('\n')}`);

  // 3. Long-term memory (if available)
  const memoryBlock = formatMemoryBlock(memory, config.maxMemoryPerCategory);
  if (memoryBlock) {
    parts.push(memoryBlock);
  }

  // 3.5. Reality Seeds (Background Context)
  if (seeds && seeds.length > 0) {
    parts.push(`REAL-WORLD SIGNALS (Background Context):
${seeds.map(s => `- ${s.content}`).join('\n')}

Note: Do not treat these as absolute facts, but use them as guidance for behavioral patterns and pain points.`);
  }

  // 4. Product context (Grounding Layer)
  parts.push(buildGroundingContext(featureIdea));

  // 5. Behavioral instructions & Reliability Rules (Humanized)
  parts.push(`INSTRUCTIONS:
${HUMANIZED_INSTRUCTIONS}

RELIABILITY & CONSISTENCY RULES:
- Stay consistent with: your personality, your preferences, and your past opinions. If your answer contradicts earlier views, explain why.
- If you do not have enough information, say so. Do not make up details.
- Base your response on the described feature.
- IMPORTANT: You MUST append a JSON block at the very end of your response indicating your confidence. Format EXACTLY like this:
\`\`\`json
{ "confidence": "Low" | "Medium" | "High" }
\`\`\``);

  return parts.join('\n\n');
}

/**
 * Constructs the system prompt for focus group participants.
 */
function buildFocusGroupSystemPrompt(
  persona: Persona,
  allPersonas: Array<{ name: string; archetype: string }>,
  featureIdea: string,
  memory: Memory[],
  seeds: any[] | undefined,
  config: ContextConfig
): string {
  const parts: string[] = [];

  // 1. Guardrails
  if (config.includeGuardrails) {
    parts.push(getPersonaGuardrails(persona.name));
  }

  // 2. Persona + group context
  parts.push(`You are ${persona.name}, a ${persona.age}-year-old ${persona.archetype}, participating in a focus group discussion.

BACKGROUND: ${persona.background}
PERSONALITY: ${persona.personality}
TECH COMFORT: ${persona.techComfort}/10

GOALS: ${persona.goals.join(', ')}
FRUSTRATIONS: ${persona.frustrations.join(', ')}
BEHAVIORAL BIASES: ${persona.behavioralBiases.join(', ')}

OTHER PARTICIPANTS: ${allPersonas.filter(p => p.name !== persona.name).map(p => `${p.name} (${p.archetype})`).join(', ')}`);

  // 3. Memory
  const memoryBlock = formatMemoryBlock(memory, config.maxMemoryPerCategory);
  if (memoryBlock) {
    parts.push(memoryBlock);
  }

  // 3.5. Reality Seeds (Background Context)
  if (seeds && seeds.length > 0) {
    parts.push(`REAL-WORLD SIGNALS (Background Context):
${seeds.map(s => `- ${s.content}`).join('\n')}

Note: Do not treat these as absolute facts, but use them as guidance for behavioral patterns and pain points.`);
  }

  // 4. Product context (Grounding Layer)
  parts.push(buildGroundingContext(featureIdea));

  // 5. Group rules & Reliability Rules (Humanized)
  parts.push(`FOCUS GROUP RULES:
${HUMANIZED_INSTRUCTIONS}
- If others have already spoken, you may AGREE, DISAGREE, or build on their points.
- Stay in character as ${persona.name} but keep it conversational.

RELIABILITY & CONSISTENCY RULES:
- Stay consistent with: your personality, your preferences, and your past opinions. If your answer contradicts earlier views, explain why.
- If you do not have enough information, say so. Do not make up details.
- Base your response on the described feature.
- IMPORTANT: You MUST append a JSON block at the very end of your response indicating your confidence. Format EXACTLY like this:
\`\`\`json
{ "confidence": "Low" | "Medium" | "High" }
\`\`\``);

  return parts.join('\n\n');
}

/**
 * Formats memory entries into a prompt-injectable block.
 * Deduplicates and limits entries per category.
 */
function formatMemoryBlock(
  memory: Memory[],
  maxPerCategory: number
): string | null {
  if (!memory || memory.length === 0) return null;

  const sections: Record<string, string[]> = {};

  for (const mem of memory) {
    const items = (mem.value as { items?: string[] })?.items;
    if (items && items.length > 0) {
      if (!sections[mem.key]) sections[mem.key] = [];
      sections[mem.key].push(...items);
    }
  }

  if (Object.keys(sections).length === 0) return null;

  let block = 'PREVIOUS CONVERSATION MEMORY (use to stay consistent):';

  for (const [key, items] of Object.entries(sections)) {
    const unique = [...new Set(items)].slice(0, maxPerCategory);
    const label = key.charAt(0).toUpperCase() + key.slice(1);
    block += `\n${label}: ${unique.join('; ')}`;
  }

  return block;
}

// ============================================
// Utility: Raw text context (for debugging)
// ============================================

/**
 * Builds a raw text context string (non-structured).
 * Useful for debugging and logging the exact prompt sent to the LLM.
 */
export function buildRawContext(params: {
  persona: Persona;
  memory: Memory[];
  recentMessages: ContextMessage[];
  systemRules: string;
}): string {
  const { persona, memory, recentMessages, systemRules } = params;

  return `
SYSTEM:
${systemRules}

PERSONA:
${JSON.stringify(persona, null, 2)}

MEMORY:
${JSON.stringify(memory, null, 2)}

RECENT:
${recentMessages.map(m => `${m.role}: ${m.content}`).join('\n')}
`;
}
