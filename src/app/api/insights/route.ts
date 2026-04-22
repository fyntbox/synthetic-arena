/**
 * API Route: /api/insights
 * 
 * Analyzes all conversation data (solo chats + focus group discussions)
 * to generate structured UX insights including pain points, feature
 * requests, sentiment analysis, and key objections.
 * 
 * GUARDRAILS:
 *  - Layer 1: Rate limiting + data sufficiency check
 *  - Layer 4: Insight Safety Layer — directional framing enforced in prompt
 *             (no absolute claims, confidence = signal strength not certainty,
 *              distribution reporting e.g. "2/3 personas disagreed")
 *  - Layer 3: Output validation (structured JSON parsing with fallbacks)
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  checkRateLimit,
  getClientIdentifier,
  INSIGHT_SAFETY_PROMPT,
} from '../../lib/moderation';
import { saveInsight } from '../../lib/database-extended';
import { startLLMTracking, logInsightGeneration } from '../../lib/observability';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.1-8b-instruct:free';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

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

    if (!OPENROUTER_API_KEY || OPENROUTER_API_KEY === 'your_openrouter_api_key_here') {
      return NextResponse.json(
        { error: 'OpenRouter API key not configured' },
        { status: 500 }
      );
    }

    const { personas, chatHistories, focusGroupHistory, featureIdea, sessionId } = await request.json();

    if (!personas || !featureIdea) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Compile all conversation data into a summary for analysis
    const conversationSummary = buildConversationSummary(
      personas,
      chatHistories || {},
      focusGroupHistory || []
    );

    // Check if there's enough data to generate meaningful insights
    if (conversationSummary.trim().length < 50) {
      return NextResponse.json(
        { error: 'Not enough conversation data. Chat with personas or run a focus group first.' },
        { status: 400 }
      );
    }

    // ── Layer 4: Insight Safety — inject directional framing rules into prompt ──
    const prompt = buildInsightsPrompt(featureIdea, conversationSummary, personas);

    // ── Observability: Track LLM call ──────────────────────────
    const tracker = startLLMTracking('insights', {
      sessionId,
      model: OPENROUTER_MODEL,
    });

    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
        'X-Title': 'Synthetic Arena - Insights',
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages: [
          {
            role: 'system',
            content: `You are an expert UX researcher analyzing user interview data. Extract structured insights and return valid JSON only. No markdown formatting or code blocks.\n\n${INSIGHT_SAFETY_PROMPT}`,
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.4,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      tracker.error(`LLM error: ${response.status}`);
      return NextResponse.json(
        { error: `LLM error: ${errorData?.error?.message || response.status}` },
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

    const insights = parseInsightsResponse(content);

    // ── Database Persistence (fire-and-forget) ──────────────────
    if (sessionId) {
      const totalItems =
        (insights.painPoints?.length || 0) +
        (insights.featureRequests?.length || 0) +
        (insights.keyObjections?.length || 0);

      saveInsight(sessionId, null, {
        painPoints: insights.painPoints || [],
        featureRequests: insights.featureRequests || [],
        sentimentSummary: insights.sentimentSummary || {},
        keyObjections: insights.keyObjections || [],
        overallConfidence: insights.overallConfidence || 50,
      }).catch((err) => console.error('[DB] saveInsight error:', err));

      logInsightGeneration(sessionId, insights.overallConfidence || 50, totalItems);
    }

    return NextResponse.json({ insights });
  } catch (error) {
    console.error('Insights generation error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * Compiles all conversations (solo chats + focus group) into a
 * readable summary for the LLM to analyze
 */
function buildConversationSummary(
  personas: Array<{ id: string; name: string; archetype: string }>,
  chatHistories: Record<string, Array<{ role: string; content: string }>>,
  focusGroupHistory: Array<{ role: string; content: string; personaName?: string }>
): string {
  let summary = '';

  // Solo interview summaries
  for (const persona of personas) {
    const history = chatHistories[persona.id];
    if (history && history.length > 0) {
      summary += `\n--- Solo Interview with ${persona.name} (${persona.archetype}) ---\n`;
      for (const msg of history) {
        const speaker = msg.role === 'user' ? 'Interviewer' : persona.name;
        summary += `${speaker}: ${msg.content}\n`;
      }
    }
  }

  // Focus group summary
  if (focusGroupHistory && focusGroupHistory.length > 0) {
    summary += `\n--- Focus Group Discussion ---\n`;
    for (const msg of focusGroupHistory) {
      const speaker = msg.role === 'user' ? 'Moderator' : (msg.personaName || 'Participant');
      summary += `${speaker}: ${msg.content}\n`;
    }
  }

  return summary;
}

/**
 * Builds the prompt for generating structured insights.
 * 
 * Now includes INSIGHT SAFETY RULES to enforce directional framing,
 * distribution reporting, and prevent overconfident absolute claims.
 */
function buildInsightsPrompt(
  featureIdea: string,
  conversationSummary: string,
  personas: Array<{ name: string; archetype: string }>
): string {
  return `Analyze the following user research conversations about the product/feature: "${featureIdea}"

Participants:
${personas.map(p => `- ${p.name} (${p.archetype})`).join('\n')}

CONVERSATION DATA:
${conversationSummary}

Generate a structured analysis in the following JSON format:
{
  "painPoints": [
    {
      "title": "Short title",
      "description": "Detailed description — use directional language like 'some personas expressed...'",
      "confidence": 75,
      "source": "Persona name(s) who expressed this",
      "severity": "high"
    }
  ],
  "featureRequests": [
    {
      "title": "Feature name",
      "description": "What personas suggested and why — use 'X/Y personas mentioned...' framing",
      "confidence": 60,
      "source": "Persona name(s)",
      "severity": "medium"
    }
  ],
  "sentimentSummary": {
    "positive": 40,
    "neutral": 35,
    "negative": 25,
    "highlights": ["Key observation 1 — include distribution e.g. '2/3 personas felt...'", "Key observation 2"]
  },
  "keyObjections": [
    {
      "title": "Objection title",
      "description": "Why personas expressed resistance — frame as 'Some personas expressed concern about...'",
      "confidence": 70,
      "source": "Persona name(s)",
      "severity": "high"
    }
  ],
  "overallConfidence": 65,
  "generatedAt": "${new Date().toISOString()}"
}

ANALYSIS RULES:
- Confidence scores are 0-100 representing SIGNAL STRENGTH from limited simulated data (NOT statistical certainty)
- Severity must be one of: "low", "medium", "high", "critical"
- Include 2-4 items per category
- Sentiment percentages must sum to 100
- Overall confidence reflects data volume and consistency
- ALWAYS use directional language: "Some personas expressed...", "There is a signal that..."
- NEVER use absolute language: "Users will definitely...", "This is guaranteed to..."
- Show DISTRIBUTION when relevant: e.g., "2/3 personas disagreed...", "1 of 3 expressed concern..."
- Disclose these are from SIMULATED personas, not real user research
- Base insights ONLY on actual conversation content — do not fabricate data

Respond with ONLY the JSON object, no other text.`;
}

/**
 * Parses the insights response from the LLM into structured data
 * Includes fallback handling for malformed responses
 */
function parseInsightsResponse(content: string) {
  try {
    let cleaned = content.trim();
    cleaned = cleaned.replace(/```json\s*/g, '').replace(/```\s*/g, '');
    cleaned = cleaned.trim();

    const parsed = JSON.parse(cleaned);

    // Validate and normalize the response structure
    return {
      painPoints: Array.isArray(parsed.painPoints) ? parsed.painPoints : [],
      featureRequests: Array.isArray(parsed.featureRequests) ? parsed.featureRequests : [],
      sentimentSummary: parsed.sentimentSummary || { positive: 33, neutral: 34, negative: 33, highlights: [] },
      keyObjections: Array.isArray(parsed.keyObjections) ? parsed.keyObjections : [],
      overallConfidence: typeof parsed.overallConfidence === 'number' ? parsed.overallConfidence : 50,
      generatedAt: parsed.generatedAt || new Date().toISOString(),
    };
  } catch (parseError) {
    console.error('Failed to parse insights:', parseError);
    console.error('Raw content:', content);

    // Return a minimal insights object
    return {
      painPoints: [{ title: 'Analysis Error', description: 'Could not fully parse insights. Try generating again.', confidence: 30, source: 'System', severity: 'low' as const }],
      featureRequests: [],
      sentimentSummary: { positive: 33, neutral: 34, negative: 33, highlights: ['Insufficient data for detailed analysis'] },
      keyObjections: [],
      overallConfidence: 20,
      generatedAt: new Date().toISOString(),
    };
  }
}
