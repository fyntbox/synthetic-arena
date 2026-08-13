import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';
import { getValidUserId } from '../../../lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ simulationId: string }> }
) {
  try {
    const { simulationId } = await params;

    if (!simulationId) {
      return NextResponse.json({ error: 'simulationId is required' }, { status: 400 });
    }

    const userId = await getValidUserId();
    const queryFilter = userId ? { simulationId, userId } : { simulationId };

    const userFlows = await prisma.userFlow.findMany({
      where: queryFilter,
      orderBy: { createdAt: 'desc' },
      take: 1
    });

    const taskFlows = await prisma.taskFlow.findMany({
      where: queryFilter,
      orderBy: { createdAt: 'desc' }
    });

    const iaNodes = await prisma.iaNode.findMany({
      where: queryFilter
    });

    const iaEdges = await prisma.iaEdge.findMany({
      where: queryFilter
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
