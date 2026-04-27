import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.1-8b-instruct:free';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    // empathyMap is no longer passed or needed
    // The segment (cluster) has all the data we need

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

    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages: [
          { role: 'system', content: 'You are an expert UX researcher. Always respond with valid JSON only.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.5,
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
    
    const personaData = JSON.parse(content);
    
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
  } catch (error) {
    console.error('Failed to generate persona:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
