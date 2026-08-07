import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';
import { requireAuth } from '../../../lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ simulationId: string }> }
) {
  try {
    const { simulationId } = await params;

    if (!simulationId) {
      return NextResponse.json({ error: 'simulationId is required' }, { status: 400 });
    }

    const userId = await requireAuth();

    const userFlows = await prisma.userFlow.findMany({
      where: { simulationId, userId },
      orderBy: { createdAt: 'desc' },
      take: 1
    });

    const taskFlows = await prisma.taskFlow.findMany({
      where: { simulationId, userId },
      orderBy: { createdAt: 'desc' }
    });

    const iaNodes = await prisma.iaNode.findMany({
      where: { simulationId, userId }
    });

    const iaEdges = await prisma.iaEdge.findMany({
      where: { simulationId, userId }
    });

    return NextResponse.json({
      userFlow: userFlows[0] || null,
      taskFlows,
      iaNodes,
      iaEdges
    });
  } catch (error) {
    console.error('[FLOWS_GET]', error);
    return NextResponse.json({ error: 'Failed to fetch flows' }, { status: 500 });
  }
}
