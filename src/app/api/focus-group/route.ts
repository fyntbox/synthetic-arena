/**
 * API Route: /api/focus-group
 * 
 * Handles focus group discussions where multiple personas respond
 * to a topic and react to each other's opinions. Each persona generates
 * a response that considers what others have said.
 * 
 * Includes Agent Reliability System checks:
 *  - Response Validation Layer (retries on hallucination)
 *  - Grounding Layer inside Context Builder
 *  - Confidence & Disagreement Signaling
 */

import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import {
  moderateInput,
  sanitizeInput,
  moderateOutput,
  checkRateLimit,
  getClientIdentifier,
  redactPII,
} from '../../lib/moderation';
import { saveMessages, getPersonaMemory } from '../../lib/database';
import { buildFocusGroupContext } from '../../lib/contextBuilder';
import { validateResponse } from '../../lib/validator';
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
      return NextResponse.json({ error: 'OpenRouter API key not configured' }, { status: 500 });
    }

    const { personas, topic, featureIdea, previousMessages, sessionId } = await request.json();

    if (!personas || !topic || !featureIdea) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const sanitizedTopic = sanitizeInput(topic, 'user', 1000);
    const moderation = moderateInput(sanitizedTopic);

    if (moderation.flagged) {
      return NextResponse.json({ error: moderation.reason }, { status: 400 });
    }

    const responseMessages = [];

    // Generate a response from each persona sequentially
    for (let i = 0; i < personas.length; i++) {
      const persona = personas[i];

      const memory = await getPersonaMemory(persona.id);
      
      const previousResponses: { personaName: string; content: string }[] = [];
      if (previousMessages) {
        for (const msg of previousMessages) {
          if (msg.role === 'assistant' && msg.personaName) {
            previousResponses.push({ personaName: msg.personaName, content: msg.content });
          }
        }
      }
      for (const msg of responseMessages) {
        previousResponses.push({ personaName: msg.personaName, content: msg.content });
      }

      const conversationContext = buildFocusGroupContext({
        persona,
        allPersonas: personas,
        memory,
        topic: sanitizedTopic,
        featureIdea,
        previousResponses,
      });

      const tracker = startLLMTracking('focus_group', {
        sessionId,
        model: OPENROUTER_MODEL,
      });

      let content = '';
      let isResponseValid = false;
      let attempts = 0;
      const maxAttempts = 2; // Generate -> Validate -> Regenerate

      while (!isResponseValid && attempts < maxAttempts) {
        attempts++;
        const response = await fetch(OPENROUTER_URL, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
            'X-Title': 'Synthetic Arena - Focus Group',
          },
          body: JSON.stringify({
            model: OPENROUTER_MODEL,
            messages: conversationContext,
            temperature: 0.75, // Temperature strategy for focus group chat
            max_tokens: 400,
          }),
        });

        if (!response.ok) {
          if (attempts === maxAttempts) tracker.error(`Focus group error: ${response.status}`);
          continue;
        }

        const data = await response.json();
        if (attempts === 1) tracker.complete(data);
        content = data.choices?.[0]?.message?.content || '';

        if (!content) break;

        const validation = await validateResponse(content, featureIdea, persona);
        if (validation.valid) {
          isResponseValid = true;
        } else if (attempts < maxAttempts) {
          conversationContext.push({ role: 'assistant', content });
          conversationContext.push({
            role: 'user',
            content: `VALIDATION FAILED. Your response violated guidelines. Issues:\n- ${validation.issues.join('\n- ')}\n\nPlease correct these issues and respond again accurately representing your archetype WITHOUT making up features.`
          });
        }
      }

      if (content) {
        const outputMod = moderateOutput(content);
        if (outputMod.flagged || outputMod.modified) {
          content = outputMod.cleanedOutput;
        }
        content = redactPII(content);

        // Extract confidence
        let confidence = 'Medium';
        const confidenceRegex = /```json\s*\{[^}]*"confidence"\s*:\s*"(Low|Medium|High)"[^}]*\}\s*```/i;
        const match = content.match(confidenceRegex);
        if (match) {
          confidence = match[1];
          content = content.replace(match[0], '').trim();
        }

        responseMessages.push({
          id: uuidv4(),
          role: 'assistant' as const,
          content,
          personaId: persona.id,
          personaName: persona.name,
          confidence,
          timestamp: new Date().toISOString(),
        });
      }
    }

    if (sessionId && responseMessages.length > 0) {
      const allMessages = [
        {
          id: uuidv4(),
          role: 'user' as const,
          content: sanitizedTopic,
          timestamp: new Date().toISOString(),
          messageType: 'focus_group',
        },
        ...responseMessages.map(m => ({ ...m, messageType: 'focus_group' })),
      ];

      saveMessages(sessionId, allMessages, 'focus_group').catch(() => {});
    }

    return NextResponse.json({ messages: responseMessages });
  } catch (error) {
    console.error('Focus group error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
