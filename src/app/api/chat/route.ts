/**
 * API Route: /api/chat
 * 
 * Handles solo interview chat with a single persona.
 * Takes the persona context, message history, and feature idea
 * to generate an in-character response from the AI persona.
 * 
 * Includes Agent Reliability System checks:
 *  - Response Validation Layer (retries on hallucination)
 *  - Grounding Layer inside Context Builder
 *  - Confidence Signaling
 */

export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import {
  moderateInput,
  sanitizeInput,
  moderateOutput,
  checkRateLimit,
  getClientIdentifier,
  redactPII,
} from '../../lib/moderation';
import { saveMessage, getPersonaMemory } from '../../lib/database';
import { extractAndSaveMemory } from '../../lib/memory';
import { buildChatContext } from '../../lib/contextBuilder';
import { validateResponse } from '../../lib/validator';
import { v4 as uuidv4 } from 'uuid';
import { startLLMTracking } from '../../lib/observability';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.1-8b-instruct:free';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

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

    if (!OPENROUTER_API_KEY || OPENROUTER_API_KEY === 'your_openrouter_api_key_here') {
      return NextResponse.json(
        { error: 'OpenRouter API key not configured' },
        { status: 500 }
      );
    }

    const { persona, messages, featureIdea, sessionId, seeds } = await request.json();

    if (!persona || !messages || !featureIdea) {
      return NextResponse.json(
        { error: 'Missing required fields: persona, messages, featureIdea' },
        { status: 400 }
      );
    }

    const latestUserMessage = messages[messages.length - 1];
    if (latestUserMessage?.role === 'user') {
      const sanitizedContent = sanitizeInput(latestUserMessage.content, 'user', 1000);
      const moderation = moderateInput(sanitizedContent);

      if (moderation.flagged) {
        return NextResponse.json(
          { error: moderation.reason },
          { status: 400 }
        );
      }
      latestUserMessage.content = redactPII(sanitizedContent);
    }

    // Agent Reliability: Context Building
    const memory = await getPersonaMemory(persona.id);
    let chatContext = buildChatContext({
      persona,
      memory,
      seeds,
      recentMessages: messages,
      featureIdea,
    });

    const tracker = startLLMTracking('chat', {
      sessionId,
      model: OPENROUTER_MODEL,
    });

    let responseText = '';
    let isResponseValid = false;
    let attempts = 0;
    const maxAttempts = 2; // Generate -> Validate -> Regenerate

    // ── Generate & Validate Loop (Agent Reliability Layer) ──
    while (!isResponseValid && attempts < maxAttempts) {
      attempts++;
      const response = await fetch(OPENROUTER_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
          'X-Title': 'Synthetic Experience - Chat',
        },
        body: JSON.stringify({
          model: OPENROUTER_MODEL,
          messages: chatContext,
          temperature: 0.8, // 0.7-0.9 per Spec
          max_tokens: 500,
        }),
      });

      if (!response.ok) {
        if (attempts === maxAttempts) {
          tracker.error(`LLM error: ${response.status}`);
          return NextResponse.json({ error: 'LLM generated an error' }, { status: 502 });
        }
        continue;
      }

      const data = await response.json();
      if (attempts === 1) tracker.complete(data); // Log only first main attempt
      
      responseText = data.choices?.[0]?.message?.content || 'I need a moment to think...';

      // Validate the response
      const validation = await validateResponse(responseText, featureIdea, persona);
      
      if (validation.valid) {
        isResponseValid = true;
        // Force regeneration by appending criticism to context as a system instruction
        chatContext.push({ role: 'assistant', content: responseText });
        chatContext.push({
          role: 'system',
          content: `[INTERNAL SYSTEM INSTRUCTION] VALIDATION FAILED. Your previous response violated guidelines. Issues:\n- ${validation.issues.join('\n- ')}\n\nPlease correct these issues and generate a new response. Stay firmly in character, address the user's latest message naturally, and do not mention this validation failure to the user.`
        });
      }
    }

    // Output Mod
    const outputModeration = moderateOutput(responseText);
    if (outputModeration.flagged || outputModeration.modified) {
      responseText = outputModeration.cleanedOutput;
    }

    // Extract Confidence Signal
    let confidence = 'Medium';
    const confidenceRegex = /```json\s*\{[^}]*"confidence"\s*:\s*"(Low|Medium|High)"[^}]*\}\s*```/i;
    const match = responseText.match(confidenceRegex);
    if (match) {
      confidence = match[1];
      responseText = responseText.replace(match[0], '').trim();
    }

    // ── Database Persistence (fire-and-forget) ──────────────────
    if (sessionId) {
      if (latestUserMessage) {
        await saveMessage(sessionId, {
          id: uuidv4(),
          role: 'user',
          content: latestUserMessage.content,
          personaId: persona.id,
          timestamp: new Date().toISOString(),
        }, 'solo');
      }

      const assistantMsgId = uuidv4();
      await saveMessage(sessionId, {
        id: assistantMsgId,
        role: 'assistant',
        content: responseText,
        personaId: persona.id,
        personaName: persona.name,
        timestamp: new Date().toISOString(),
      }, 'solo');

      await extractAndSaveMemory(persona.id, sessionId, persona.name, responseText);
    }

    return NextResponse.json({ response: responseText, confidence });
  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
