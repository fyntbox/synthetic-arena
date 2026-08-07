import { NextRequest, NextResponse } from 'next/server';
import { getPrisma } from '../../../lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const prisma = getPrisma();
    const { session_id, featureInput } = await request.json();

    if (!session_id) {
      return NextResponse.json({ error: 'Missing session_id' }, { status: 400 });
    }

    // 1. Fetch personas (up to 50)
    const personas = await prisma.persona.findMany({
      where: { sessionId: session_id },
      take: 50,
    });

    if (personas.length === 0) {
      return NextResponse.json({ error: 'No personas found for this session' }, { status: 404 });
    }

    // 2. Create simulation
    const simulation = await (prisma.simulation as any).create({
      data: {
        sessionId: session_id,
        mode: 'multi_agent',
        status: 'ready',
        featureInput: featureInput || {},
        config: {
          maxTurns: 5,
        },
      },
    });

    // 3. Insert into simulation_agents
    const agentsData = personas.map(persona => ({
      simulationId: simulation.id,
      personaId: persona.id,
      isActive: false, // User will select them later
      role: 'participant',
    }));

    await prisma.simulationAgent.createMany({
      data: agentsData,
    });

    return NextResponse.json({
      simulation_id: simulation.id,
      message: `Simulation initialized with ${agentsData.length} agents`,
    });
  } catch (error) {
    console.error('Simulation init error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
