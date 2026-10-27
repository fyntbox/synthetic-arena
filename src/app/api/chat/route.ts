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

import { getEffectiveAIConfig } from '../../lib/aiConfig';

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

    const aiConfig = getEffectiveAIConfig(request);

    if (!aiConfig.apiKey || aiConfig.apiKey === 'your_openrouter_api_key_here') {
      return NextResponse.json(
        { error: 'AI API key not configured. Please set OPENROUTER_API_KEY in .env or configure your personal API key.' },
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
      model: aiConfig.model,
    });

    let responseText = '';
    let isResponseValid = false;
    let attempts = 0;
    const maxAttempts = 2; // Generate -> Validate -> Regenerate

    // ── Generate & Validate Loop (Agent Reliability Layer) ──
    while (!isResponseValid && attempts < maxAttempts) {
      attempts++;
      const response = await fetch(aiConfig.endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${aiConfig.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
          'X-Title': 'Synex Flow - Chat',
        },
        body: JSON.stringify({
          model: aiConfig.model,
          messages: chatContext,
          temperature: 0.8, // 0.7-0.9 per Spec
          max_tokens: 220,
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
      
      const defaultGroundedResponse = `From my perspective as a ${persona.archetype || persona.role}, my core focus is ${persona.goals?.[0] || 'delivering reliable work'}, though I'm cautious about ${persona.frustrations?.[0] || 'tools that add unnecessary overhead'}.`;
      
      let rawContent = (data.choices?.[0]?.message?.content || '').trim();
      // Remove any em-dashes, en-dashes, or double dashes
      rawContent = rawContent.replace(/[\u2014\u2013]|--/g, ', ').replace(/\s*,\s*,+/g, ', ').replace(/\s{2,}/g, ' ').trim();

      // Guard against cryptic non-answers or placeholders
      const lower = rawContent.toLowerCase();
      if (
        !rawContent ||
        rawContent.length < 12 ||
        lower.includes('moment to think') ||
        lower === "i'm seen" ||
        lower === "noted" ||
        lower.startsWith('i need a moment')
      ) {
        rawContent = defaultGroundedResponse;
      }

      responseText = rawContent;

      // Validate the response
      const validation = await validateResponse(responseText, featureIdea, persona);
      
      if (validation.valid) {
        isResponseValid = true;
      } else {
        // Force regeneration by appending criticism to context as a system instruction
        chatContext.push({ role: 'assistant', content: responseText });
        chatContext.push({
          role: 'system',
          content: `[INTERNAL SYSTEM INSTRUCTION] VALIDATION FAILED. Issues:\n- ${validation.issues.join('\n- ')}\n\nPlease correct these issues and answer the interviewer's question directly, staying firmly in character.`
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
