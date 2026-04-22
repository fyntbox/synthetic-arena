/**
 * API helper functions for communicating with backend routes
 * Centralizes all fetch calls with error handling
 * 
 * All functions now pass sessionId when available so the backend
 * can persist data to Supabase (fire-and-forget).
 */

import { FeatureInput, Persona, ChatMessage, InsightData } from './types';

const API_BASE = '';

// ============================================
// Persona Generation
// ============================================

/**
 * Calls the /api/generate-personas endpoint to create AI personas
 * based on the user's feature/product idea.
 * Returns both the personas array and the server-generated sessionId.
 */
export async function generatePersonas(
  featureInput: FeatureInput
): Promise<{ personas: Persona[]; sessionId: string }> {
  const response = await fetch(`${API_BASE}/api/generate-personas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(featureInput),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to generate personas' }));
    throw new Error(error.error || 'Failed to generate personas');
  }

  const data = await response.json();
  return { personas: data.personas, sessionId: data.sessionId };
}

// ============================================
// Solo Chat
// ============================================

/**
 * Sends a message to a specific persona and receives their response.
 * Passes sessionId so the backend can persist messages + extract memory.
 */
export async function sendChatMessage(
  persona: Persona,
  messages: ChatMessage[],
  featureIdea: string,
  sessionId?: string
): Promise<string> {
  const response = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      persona,
      messages: messages.map(m => ({ role: m.role, content: m.content })),
      featureIdea,
      sessionId,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to send message' }));
    throw new Error(error.error || 'Failed to send message');
  }

  const data = await response.json();
  return data.response;
}

// ============================================
// Focus Group
// ============================================

/**
 * Initiates a focus group discussion where multiple personas
 * respond to a topic and interact with each other.
 * Passes sessionId so the backend can persist all messages.
 */
export async function startFocusGroup(
  personas: Persona[],
  topic: string,
  featureIdea: string,
  previousMessages: ChatMessage[],
  sessionId?: string
): Promise<ChatMessage[]> {
  const response = await fetch(`${API_BASE}/api/focus-group`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      personas,
      topic,
      featureIdea,
      previousMessages: previousMessages.map(m => ({
        role: m.role,
        content: m.content,
        personaName: m.personaName,
      })),
      sessionId,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Focus group failed' }));
    throw new Error(error.error || 'Focus group failed');
  }

  const data = await response.json();
  return data.messages;
}

// ============================================
// Insights Generation
// ============================================

/**
 * Generates structured insights from all conversation histories
 * Analyzes pain points, feature requests, sentiment, and objections
 */
export async function generateInsights(
  personas: Persona[],
  chatHistories: Record<string, ChatMessage[]>,
  focusGroupHistory: ChatMessage[],
  featureIdea: string
): Promise<InsightData> {
  const response = await fetch(`${API_BASE}/api/insights`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      personas,
      chatHistories,
      focusGroupHistory,
      featureIdea,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to generate insights' }));
    throw new Error(error.error || 'Failed to generate insights');
  }

  const data = await response.json();
  return data.insights;
}
