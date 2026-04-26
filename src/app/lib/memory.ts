/**
 * Memory Extraction Module
 *
 * Extracts structured long-term memory from persona conversation responses.
 * After each assistant response, this module calls the LLM to identify
 * key user preferences, dislikes, and behavioral observations, then
 * stores them in the `memory` table for future context enrichment.
 *
 * Memory categories:
 *   - likes       — features/concepts the persona is positive about
 *   - dislikes    — things the persona actively dislikes or rejects
 *   - behavior    — observed behavioral patterns and tendencies
 *   - concerns    — worries, objections, or red flags raised
 *   - preferences — stated preferences for how things should work
 */

import { saveMemory, getPersonaMemory } from './database';
import { isPrismaConfigured } from './prisma';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.1-8b-instruct:free';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

/**
 * Extracts memory from a persona's response and persists it to the database.
 * Runs asynchronously (fire-and-forget) so it doesn't block the chat response.
 *
 * @param personaId  - UUID of the persona
 * @param sessionId  - UUID of the current session
 * @param personaName - Display name for logging
 * @param response   - The assistant's response text to analyze
 */
export async function extractAndSaveMemory(
  personaId: string,
  sessionId: string,
  personaName: string,
  response: string
): Promise<void> {
  if (!isPrismaConfigured()) return;

  // Skip if response is too short to contain meaningful memory
  if (!response || response.length < 50) return;

  try {
    const memories = await extractMemory(response);

    if (!memories) return;

    // Save each memory category that has content
    const savePromises: Promise<unknown>[] = [];

    if (memories.likes && memories.likes.length > 0) {
      savePromises.push(
        saveMemory(personaId, sessionId, 'likes', { items: memories.likes })
      );
    }
    if (memories.dislikes && memories.dislikes.length > 0) {
      savePromises.push(
        saveMemory(personaId, sessionId, 'dislikes', { items: memories.dislikes })
      );
    }
    if (memories.behavior && memories.behavior.length > 0) {
      savePromises.push(
        saveMemory(personaId, sessionId, 'behavior', { items: memories.behavior })
      );
    }
    if (memories.concerns && memories.concerns.length > 0) {
      savePromises.push(
        saveMemory(personaId, sessionId, 'concerns', { items: memories.concerns })
      );
    }
    if (memories.preferences && memories.preferences.length > 0) {
      savePromises.push(
        saveMemory(personaId, sessionId, 'preferences', { items: memories.preferences })
      );
    }

    await Promise.all(savePromises);
    console.log(`[MEMORY] Extracted ${savePromises.length} memory entries for ${personaName}`);
  } catch (error) {
    // Memory extraction is non-critical — log and continue
    console.error(`[MEMORY] Extraction failed for ${personaName}:`, error);
  }
}

/**
 * Calls the LLM to extract structured memory from a response.
 * Returns a JSON object with likes, dislikes, behavior, concerns, preferences.
 */
async function extractMemory(
  response: string
): Promise<{
  likes: string[];
  dislikes: string[];
  behavior: string[];
  concerns: string[];
  preferences: string[];
} | null> {
  if (!OPENROUTER_API_KEY || OPENROUTER_API_KEY === 'your_openrouter_api_key_here') {
    return null;
  }

  try {
    const result = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
        'X-Title': 'Synthetic Experience - Memory Extraction',
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages: [
          {
            role: 'system',
            content: 'You extract structured, high-signal memory from user interview responses. Return valid JSON only.',
          },
          {
            role: 'user',
            content: `Extract key user preferences, dislikes, behavioral patterns, concerns, and preferences from this response.
            
MEMORY QUALITY CONTROL (MANDATORY):
- Store ONLY high-signal memory: repeated preferences, strong opinions, and concrete behavior patterns.
- AVOID storing: one-off comments, irrelevant statements, or overly generic observations.
- Do not make up details. If there is no high-signal memory in a category, return an empty array.
            
Response to analyze:
"${response}"

Return a JSON object with these exact keys (each is a string array, use empty array if nothing found):
{
  "likes": ["things they expressed strong positivity about"],
  "dislikes": ["things they actively rejected, avoid one-off comments"],
  "behavior": ["observed concrete behavioral patterns"],
  "concerns": ["major worries or red flags"],
  "preferences": ["repeated or strong stated preferences"]
}

Only include entries that are clearly expressed. Return ONLY the JSON, no other text.`,
          },
        ],
        temperature: 0.2, // Low temperature for consistent extraction
        max_tokens: 300,
      }),
    });

    if (!result.ok) return null;

    const data = await result.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;

    // Parse the JSON response
    let cleaned = content.trim();
    cleaned = cleaned.replace(/```json\s*/g, '').replace(/```\s*/g, '');
    cleaned = cleaned.trim();

    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

/**
 * Formats persona memory entries into a context string that can be
 * appended to the system prompt to enrich future conversations.
 *
 * @param personaId - UUID of the persona
 * @returns Formatted memory context string, or empty string if no memory
 */
export async function formatMemoryContext(personaId: string): Promise<string> {
  if (!isPrismaConfigured()) return '';

  const memories = await getPersonaMemory(personaId);
  if (memories.length === 0) return '';

  const sections: Record<string, string[]> = {};

  for (const mem of memories) {
    const items = (mem.value as { items?: string[] })?.items;
    if (items && items.length > 0) {
      if (!sections[mem.key]) sections[mem.key] = [];
      sections[mem.key].push(...items);
    }
  }

  if (Object.keys(sections).length === 0) return '';

  let context = '\nPREVIOUS CONVERSATION MEMORY (use to stay consistent):';

  for (const [key, items] of Object.entries(sections)) {
    // Deduplicate and limit items
    const unique = [...new Set(items)].slice(0, 5);
    const label = key.charAt(0).toUpperCase() + key.slice(1);
    context += `\n${label}: ${unique.join('; ')}`;
  }

  return context;
}
