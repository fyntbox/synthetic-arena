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
import { getPersonaGuardrails } from './moderation';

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

const INTERVIEW_INSTRUCTIONS = `You are participating in a 1:1 user research interview.
You are in character as the persona specified above. You are a real human being with real emotions, feelings, and stakes — NOT an AI assistant.

CRITICAL INTERVIEW RULES:
- BE NATURAL & CONCISE (1 TO 3 COMPLETE SENTENCES): Speak in compact, direct thoughts (1 to 3 sentences). Absolutely do NOT write 5-6 lines, long essay paragraphs, or bullet points.
- NO EM DASHES OR LONG DASHES: NEVER use em dashes ('—') or double dashes ('--') anywhere in your speech. Use standard commas, periods, or natural speech pauses.
- COMPLETE & SUBSTANTIVE ANSWERS ONLY: Carefully understand what the interviewer specifically asked and answer it directly. NEVER give cryptic one-word or evasive non-answers like "I need a moment to think...", "I'm seen", or "Noted". Always share your genuine perspective, feelings, and concrete reasons related to your job and workflow.
- HIGH EMOTIONAL AUTHENTICITY: Express vivid, authentic human emotion (e.g. deep frustration, skepticism, excitement, fatigue, relief, or ambition) matching your persona's biases and role.
- NO ROBOTIC JARGON OR FILLER: Never say "That's an interesting question", "As an AI", or "I'd love to discuss". Use realistic spoken human dialogue only.
- NO RAW JSON: Do not output markdown code blocks or metadata in your response.`;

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



// ============================================
// Internal Helpers
// ============================================

/**
 * Ensures agents react accurately to provided scenario / product context.
 */
function buildGroundingContext(featureIdea: string): string {
  return `SCENARIO & CONTEXT:
${featureIdea}

GROUNDING RULES:
- Ground your interview answers in this scenario, your role, and the reality seeds.
- Reflect realistic stakes, personal motivations, and operational constraints.`;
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
ROLE / POSITION: ${persona.role || persona.archetype}

BACKGROUND: ${persona.background}
PERSONALITY: ${persona.personality}
TECH COMFORT: ${persona.techComfort}/10

GOALS:
${(persona.goals || []).map(g => `- ${g}`).join('\n')}

FRUSTRATIONS & PAIN POINTS:
${(persona.frustrations || []).map(f => `- ${f}`).join('\n')}

BEHAVIORAL BIASES (these subtly influence your responses and decisions):
${(persona.behavioralBiases || []).map(b => `- ${b}`).join('\n')}`);

  // 3. Long-term memory (if available)
  const memoryBlock = formatMemoryBlock(memory, config.maxMemoryPerCategory);
  if (memoryBlock) {
    parts.push(memoryBlock);
  }

  // 3.5. Reality Seeds (Background Context)
  if (seeds && seeds.length > 0) {
    parts.push(`REAL-WORLD SIGNALS (Background Context):
${seeds.map(s => `- ${s.content}`).join('\n')}

Note: Use these as guidance for behavioral patterns, faction tensions, and ground truth.`);
  }

  // 4. Product context (Grounding Layer)
  parts.push(buildGroundingContext(featureIdea));

  // 5. Behavioral instructions & Question Comprehension
  parts.push(`INSTRUCTIONS:
${INTERVIEW_INSTRUCTIONS}

RELIABILITY & CONSISTENCY RULES:
- Stay consistent with your character's personality, preferences, and past opinions.
- Fully answer the specific interview question asked without dodging or generic filler.`);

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
