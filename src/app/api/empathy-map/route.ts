/**
 * API Route: /api/empathy-map
 * 
 * Generates an empathy map for a single persona based on their
 * interview (solo-chat) conversation history. The map is derived
 * exclusively from the interview data — not fabricated.
 */

export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import {
  checkRateLimit,
  getClientIdentifier,
} from '../../lib/moderation';
import { startLLMTracking } from '../../lib/observability';
import { prisma } from '../../lib/prisma';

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

    const { persona, messages, featureIdea } = await request.json();

    if (!persona || !messages || !featureIdea) {
      return NextResponse.json(
        { error: 'Missing required fields: persona, messages, featureIdea' },
        { status: 400 }
      );
    }

    if (messages.length < 2) {
      return NextResponse.json(
        { error: 'At least one complete interview exchange is required' },
        { status: 400 }
      );
    }

    // Build a transcript from the interview messages
    const transcript = messages
      .map((m: { role: string; content: string }) => {
        const speaker = m.role === 'user' ? 'Interviewer' : persona.name;
        return `${speaker}: ${m.content}`;
      })
      .join('\n\n');

    const prompt = `You are an expert UX researcher. Analyze the following interview transcript between a UX researcher and "${persona.name}" (${persona.archetype}, age ${persona.age}).

The interview is about: ${featureIdea}

<transcript>
${transcript}
</transcript>

Based ONLY on what the persona ("${persona.name}") said in this interview, generate an empathy map with the following 6 categories. Each category should have 3-5 bullet points grounded in the interview data. 
IMPORTANT: Do not extract any quotes, thoughts, actions, or feelings from the Interviewer. You must only analyze and extract from ${persona.name}'s responses. Do not invent information that was not discussed.

Return ONLY a JSON object with this exact structure:
{
  "says": ["Direct quotes or paraphrased statements from the interviewee"],
  "thinks": ["Underlying thoughts, assumptions, or mental models revealed"],
  "does": ["Actions, behaviors, or habits mentioned or implied"],
  "feels": ["Emotions, frustrations, or sentiments expressed or implied"],
  "pains": ["Pain points, blockers, or negative experiences discussed"],
  "gains": ["Desired outcomes, goals, or positive expectations mentioned"]
}

Respond with ONLY the JSON object, no other text.`;

    const tracker = startLLMTracking('empathy-map', {
      model: OPENROUTER_MODEL,
    });

    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
        'X-Title': 'Synthetic Experience - Empathy Map',
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages: [
          {
            role: 'system',
            content: 'You are an expert UX researcher that creates empathy maps from interview data. Always respond with valid JSON only, no markdown formatting or code blocks.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.4, // Low temperature for analytical accuracy
        max_tokens: 100000,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('OpenRouter API error:', errorData);
      tracker.error(`LLM API error: ${response.status}`);
      return NextResponse.json(
        { error: `LLM API error: ${response.status}` },
        { status: 502 }
      );
    }

    const data = await response.json();
    tracker.complete(data);
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return NextResponse.json(
        { error: 'No response from LLM' },
        { status: 502 }
      );
    }

    // Parse the empathy map JSON
    const empathyMap = parseEmpathyMapResponse(content);

    // Persist to database
    try {
      await (prisma.persona as any).update({
        where: { id: persona.id },
        data: {
          empathyMap: empathyMap,
          isVerified: true
        }
      });
    } catch (dbError) {
      console.error('Failed to update persona empathy map in DB:', dbError);
      // We still return the empathy map to the UI even if DB update fails
    }

    return NextResponse.json({ empathyMap, personaId: persona.id });
  } catch (error) {
    console.error('Empathy map generation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * Parse the LLM response into a structured empathy map.
 * Handles markdown code blocks and malformed JSON.
 */
function parseEmpathyMapResponse(content: string) {
  try {
    let cleaned = content.trim();
    cleaned = cleaned.replace(/```json\s*/g, '').replace(/```\s*/g, '');

    // Find the JSON object
    const startIndex = cleaned.indexOf('{');
    const endIndex = cleaned.lastIndexOf('}');
    if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
      cleaned = cleaned.substring(startIndex, endIndex + 1);
    }

    const parsed = JSON.parse(cleaned);

    // Validate and normalize
    return {
      says: Array.isArray(parsed.says) ? parsed.says.slice(0, 5) : ['No direct quotes extracted'],
      thinks: Array.isArray(parsed.thinks) ? parsed.thinks.slice(0, 5) : ['No thoughts inferred'],
      does: Array.isArray(parsed.does) ? parsed.does.slice(0, 5) : ['No actions identified'],
      feels: Array.isArray(parsed.feels) ? parsed.feels.slice(0, 5) : ['No emotions captured'],
      pains: Array.isArray(parsed.pains) ? parsed.pains.slice(0, 5) : ['No pain points found'],
      gains: Array.isArray(parsed.gains) ? parsed.gains.slice(0, 5) : ['No gains identified'],
    };
  } catch (parseError) {
    console.error('Failed to parse empathy map response:', parseError);
    console.error('Raw content:', content);

    return {
      says: ['Unable to parse interview data — please try again.'],
      thinks: ['Analysis could not be completed.'],
      does: ['Retry recommended.'],
      feels: ['Uncertain — data extraction failed.'],
      pains: ['Response parsing error.'],
      gains: ['Please regenerate this empathy map.'],
    };
  }
}
