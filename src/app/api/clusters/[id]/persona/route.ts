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
      where: { id }
    });

    if (!cluster) {
      return NextResponse.json({ error: 'Cluster not found' }, { status: 404 });
    }

    const prompt = `You are an expert UX Researcher. Create a synthesized Persona based on a cluster of users and their empathy map.
Cluster Title: ${cluster.title}
Cluster Summary: ${cluster.summary}
Key Patterns: ${JSON.stringify(cluster.keyPatterns)}
Conflicts: ${JSON.stringify(cluster.conflicts)}

Output Structure:
{
  "name": "Fictional Name",
  "type": "Persona Type/Archetype",
  "goals": ["Goal 1", "Goal 2"],
  "frustrations": ["Frustration 1", "Frustration 2"],
  "behavior": "Short description of behavior",
  "based_on_cluster": "Reference to the cluster title"
}
Respond with ONLY the JSON object, no other text.`;

    const { content } = await callAIChatCompletion(aiConfig, {
      messages: [{ role: 'user', content: prompt }],
      system: 'You are an expert UX researcher. Always respond with valid JSON only.',
      temperature: 0.5,
      max_tokens: 2500,
    });

    // Clean up JSON response
    let cleaned = content.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    const startIndex = cleaned.indexOf('{');
    const endIndex = cleaned.lastIndexOf('}');
    if (startIndex !== -1 && endIndex !== -1) {
      cleaned = cleaned.substring(startIndex, endIndex + 1);
    }

    const personaData = JSON.parse(cleaned);

    // Fetch the simulation to get the correct sessionId
    const simulation = await prisma.simulation.findUnique({
      where: { id: cluster.simulationId }
    });

    if (!simulation) {
      throw new Error("Simulation not found for this cluster");
    }

    // Store in personas table
    const savedPersona = await prisma.persona.create({
      data: {
        sessionId: simulation.sessionId, 
        name: personaData.name || "Synthesized User",
        archetype: personaData.type || "Segment Representative",
        role: "Synthesized Persona",
        goals: personaData.goals || [],
        frustrations: personaData.frustrations || [],
        personality: personaData.behavior || "",
        background: `Based on segment: ${personaData.based_on_cluster || cluster.title}`,
        empathyMap: {} // Default empty object
      }
    });

    return NextResponse.json({ persona: savedPersona });
  } catch (error: any) {
    console.error('Failed to generate persona:', error);
    return NextResponse.json({
      error: sanitizeErrorMessage(error, 'Failed to generate persona.')
    }, { status: 500 });
  }
}
