import { NextRequest, NextResponse } from 'next/server';
import { getPrisma } from '../../../../lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const prisma = getPrisma();
    const resolvedParams = await params;
    const simulationId = resolvedParams.id;

    if (!simulationId) {
      return NextResponse.json({ error: 'Missing simulation id' }, { status: 400 });
    }

    const agents = await prisma.simulationAgent.findMany({
      where: { simulationId },
      include: {
        persona: true,
      },
    });

    return NextResponse.json({ agents });
  } catch (error) {
    console.error('Simulation get agents error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
