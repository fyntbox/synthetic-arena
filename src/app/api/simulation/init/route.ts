import { NextRequest, NextResponse } from 'next/server';
import { getPrisma } from '../../../lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const prisma = getPrisma();
    const { session_id, featureInput } = await request.json();

    if (!session_id) {
      return NextResponse.json({ error: 'Missing session_id' }, { status: 400 });
    }

    // Ensure session exists
    let session = await prisma.session.findUnique({ where: { id: session_id } });
    if (!session) {
      session = await prisma.session.create({
        data: {
          id: session_id,
          title: (featureInput?.idea || 'Data-Driven Research').slice(0, 60),
          userInput: featureInput?.idea || 'User-Provided Research Data',
        },
      });
    }

    // 1. Fetch personas if any exist
    const personas = await prisma.persona.findMany({
      where: { sessionId: session_id },
      take: 100,
    });

    // 2. Create simulation
    const isDirectData = Boolean(featureInput?.isDirectData || featureInput?.dataSource === 'upload');
    const simulation = await (prisma.simulation as any).create({
      data: {
        sessionId: session_id,
        mode: isDirectData ? 'data_upload' : 'multi_agent',
        status: 'ready',
        featureInput: featureInput || {},
        config: {
          maxTurns: 5,
        },
      },
    });

    // 3. Insert into simulation_agents if personas exist
    if (personas.length > 0) {
      const agentsData = personas.map(persona => ({
        simulationId: simulation.id,
        personaId: persona.id,
        isActive: false,
        role: 'participant',
      }));

      await prisma.simulationAgent.createMany({
        data: agentsData,
      });
    }

    return NextResponse.json({
      simulation_id: simulation.id,
      message: `Simulation initialized with ${personas.length} agents`,
    });
  } catch (error) {
    console.error('Simulation init error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
