import { NextRequest, NextResponse } from 'next/server';
import { Persona } from '../../../lib/types';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.1-8b-instruct:free';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

export async function POST(request: NextRequest) {
  try {
    const { feature_idea, personas } = await request.json() as { feature_idea: string, personas: Persona[] };

    if (!feature_idea || !personas || !Array.isArray(personas)) {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
    }

    // Simplified payload to send to LLM to save tokens
    const personaList = personas.map(p => ({
      persona_id: p.id,
      archetype: p.archetype,
      goals: p.goals.slice(0, 2),
      frustrations: p.frustrations.slice(0, 2),
      techComfort: p.techComfort
    }));

    const prompt = `You are a relevance scoring engine.
Given the product idea: "${feature_idea}"

Score the relevance of each persona to this idea on a scale of 0.0 to 1.0.
A score > 0.75 means they are highly relevant and must be included.
A score > 0.4 means they are somewhat relevant.
A score < 0.4 means they are irrelevant.

Here are the personas:
${JSON.stringify(personaList)}

Return ONLY a JSON array of objects with "persona_id" and "score" properties. No markdown, no explanation.
Example: [{"persona_id": "123", "score": 0.9}]`;

    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.1,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      throw new Error(`LLM Error: ${response.status}`);
    }

    const data = await response.json();
    let content = data.choices[0].message.content.trim();
    content = content.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();

    const scores = JSON.parse(content);
    return NextResponse.json({ scores });
  } catch (error) {
    console.error('Relevance API Error:', error);
    // Fallback: synthetically generate random/heuristic scores
    return NextResponse.json({ error: 'Failed to score' }, { status: 500 });
  }
}
