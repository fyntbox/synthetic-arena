import { NextRequest, NextResponse } from 'next/server';
import { getPrisma } from '../../../lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const prisma = getPrisma();
    const { simulation_id, active_agent_ids } = await request.json();

    if (!simulation_id || !Array.isArray(active_agent_ids)) {
      return NextResponse.json({ error: 'Missing or invalid parameters' }, { status: 400 });
    }

    // Validate simulation_id is a valid UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(simulation_id)) {
      return NextResponse.json({ error: 'Invalid simulation_id format' }, { status: 400 });
    }

    // Filter active_agent_ids to only valid UUIDs
    const valid_active_ids = active_agent_ids.filter(id => typeof id === 'string' && uuidRegex.test(id));

    if (valid_active_ids.length > 12) {
      return NextResponse.json({ error: 'Max 12 active agents allowed' }, { status: 400 });
    }

    // 1. Reset all agents for this simulation to inactive
    await prisma.simulationAgent.updateMany({
      where: { simulationId: simulation_id },
      data: { isActive: false },
    });

    // 2. Set selected agents to active
    if (valid_active_ids.length > 0) {
      await prisma.simulationAgent.updateMany({
        where: {
          simulationId: simulation_id,
          personaId: { in: valid_active_ids },
        },
        data: { isActive: true },
      });
    }

    return NextResponse.json({
      message: `${valid_active_ids.length} agents selected successfully`,
    });
  } catch (error) {
    console.error('Simulation select-agents error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
