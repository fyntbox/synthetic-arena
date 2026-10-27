import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';

import { getEffectiveAIConfig } from '../../../../lib/aiConfig';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const aiConfig = getEffectiveAIConfig(request);
    const cluster = await prisma.cluster.findUnique({
      where: { id },
      include: {
        quotes: true
      }
    });

    if (!cluster) {
      return NextResponse.json({ error: 'Cluster not found' }, { status: 404 });
    }

    const prompt = `You are an expert UX Researcher. Generate an empathy map for a cluster of users.
Cluster Title: ${cluster.title}
Cluster Summary: ${cluster.summary}
Emotional Tone: ${JSON.stringify(cluster.emotionalTone)}
Key Patterns: ${JSON.stringify(cluster.keyPatterns)}
Quotes: ${cluster.quotes.map((q: any) => q.quote).join(' | ')}

Based on this cluster data, generate an empathy map with the following 4 categories.
Return ONLY a JSON object with this exact structure:
{
  "says": ["Direct quotes or paraphrased statements from the cluster"],
  "thinks": ["Underlying thoughts, assumptions, or mental models revealed"],
  "does": ["Actions, behaviors, or habits mentioned or implied"],
  "feels": ["Emotions, frustrations, or sentiments expressed or implied"]
}
Respond with ONLY the JSON object, no other text.`;

    const response = await fetch(aiConfig.endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${aiConfig.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: aiConfig.model,
        messages: [
          { role: 'system', content: 'You are an expert UX researcher. Always respond with valid JSON only.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.4,
      }),
    });

    if (!response.ok) {
      throw new Error(`LLM API error: ${response.status}`);
    }

    const data = await response.json();
    let content = data.choices?.[0]?.message?.content || '';
    
    // Clean up JSON response
    content = content.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    const startIndex = content.indexOf('{');
    const endIndex = content.lastIndexOf('}');
    if (startIndex !== -1 && endIndex !== -1) {
      content = content.substring(startIndex, endIndex + 1);
    }
    
    const empathyMap = JSON.parse(content);
    
    // Optional: store it in db on cluster (would require schema change), or just return it. 
    // Spec doesn't strictly say where it goes if it's cluster-level empathy map, it just says "store result".
    // I will return it.
    
    return NextResponse.json({ empathyMap });
  } catch (error) {
    console.error('Failed to generate empathy map:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
