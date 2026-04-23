import { NextResponse } from 'next/server';
import { createRealitySeed } from '@/app/lib/seeds';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.1-8b-instruct:free';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

export async function POST(req: Request) {
  try {
    const { content, source, domain } = await req.json();
    if (!content) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 });
    }

    if (!OPENROUTER_API_KEY) {
      return NextResponse.json({ error: 'OpenRouter API key not configured' }, { status: 500 });
    }

    const prompt = `
Extract behavioral insights from the following text.
Focus on:
- pain points
- motivations
- drop-off reasons
Return structured JSON with the following format:
{
  "insights": [
    {
      "content": "string",
      "tags": {
        "behavior": "string",
        "sentiment": "positive|negative|neutral"
      },
      "specificity": number (1-10),
      "clarity": number (1-10),
      "frequency": number (1-10),
      "reliability": number (1-10)
    }
  ]
}

Text to process:
${content}
    `;

    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' }
      }),
    });

    if (!response.ok) {
      throw new Error(`LLM error: ${response.status}`);
    }

    const data = await response.json();
    let resultText = data.choices?.[0]?.message?.content || '{}';
    
    // Quick sanitization in case the model returns markdown JSON blocks
    if (resultText.startsWith('```json')) {
      resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
    }

    const extracted = JSON.parse(resultText);
    const insights = extracted.insights || [];
    
    const createdSeeds = [];
    for (const insight of insights) {
      // Calculate quality score
      const { specificity = 5, clarity = 5, frequency = 5, reliability = 5 } = insight;
      const score = (specificity + clarity + frequency + reliability) / 4 / 10; // Normalize to 0-1

      const seedData = {
        content: insight.content,
        tags: insight.tags || {},
        domain: domain || 'general',
        source: source || 'unknown',
        qualityScore: score,
        confidenceScore: score * 0.9,
        weight: 1.0
      };

      // TODO: Deduplication could be done here (if similarity(seed1, seed2) > 0.9)
      const seed = await createRealitySeed(seedData);
      if (seed) createdSeeds.push(seed);
    }

    return NextResponse.json({ success: true, data: createdSeeds });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
