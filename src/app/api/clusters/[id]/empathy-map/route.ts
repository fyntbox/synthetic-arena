import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';
import { getEffectiveAIConfig, callAIChatCompletion } from '../../../../lib/aiConfig';
import { sanitizeErrorMessage } from '../../../../lib/errors';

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

    const { content } = await callAIChatCompletion(aiConfig, {
      messages: [{ role: 'user', content: prompt }],
      system: 'You are an expert UX researcher. Always respond with valid JSON only.',
      temperature: 0.4,
      max_tokens: 2500,
    });

    // Clean up JSON response
    let cleaned = content.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    const startIndex = cleaned.indexOf('{');
    const endIndex = cleaned.lastIndexOf('}');
    if (startIndex !== -1 && endIndex !== -1) {
      cleaned = cleaned.substring(startIndex, endIndex + 1);
    }

    const empathyMap = JSON.parse(cleaned);
    return NextResponse.json({ empathyMap });
  } catch (error: any) {
    console.error('Failed to generate empathy map:', error);
    return NextResponse.json({
      error: sanitizeErrorMessage(error, 'Failed to generate empathy map.')
    }, { status: 500 });
  }
}
