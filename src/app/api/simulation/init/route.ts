import { NextRequest, NextResponse } from 'next/server';
import { getPrisma } from '../../../lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const prisma = getPrisma();
    const { session_id } = await request.json();

    if (!session_id) {
      return NextResponse.json({ error: 'Missing session_id' }, { status: 400 });
    }

    // 1. Fetch 50 personas (or however many exist for this session)
    const personas = await prisma.persona.findMany({
      where: { sessionId: session_id },
      take: 50,
    });

    if (personas.length === 0) {
      return NextResponse.json({ error: 'No personas found for this session' }, { status: 404 });
    }

    // 2. Create simulation
    const simulation = await prisma.simulation.create({
      data: {
        sessionId: session_id,
        mode: 'multi_agent',
        status: 'active',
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
