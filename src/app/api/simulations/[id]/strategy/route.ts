import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';

/**
 * GET /api/simulations/:id/strategy
 * Returns the most recently generated strategy for a given simulation, if any.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const strategy = await prisma.strategy.findFirst({
      where: { simulationId: id },
      orderBy: { createdAt: 'desc' },
      include: {
        goals: true,
        opportunities: true,
        ideas: true,
        principles: true,
      },
    });

    return NextResponse.json({ strategy: strategy ?? null });
  } catch (error) {
    console.error('[SIMULATION_STRATEGY_GET]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
