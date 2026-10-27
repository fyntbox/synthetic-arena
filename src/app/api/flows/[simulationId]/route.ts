import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ simulationId: string }> }
) {
  try {
    const { simulationId } = await params;

    if (!simulationId || simulationId === 'undefined' || simulationId === 'null' || !UUID_REGEX.test(simulationId)) {
      return NextResponse.json({
        userFlow: null,
        taskFlows: [],
        iaNodes: [],
        iaEdges: [],
      });
    }

    const [userFlows, taskFlows, iaNodes, iaEdges] = await Promise.all([
      prisma.userFlow.findMany({
        where: { simulationId },
        orderBy: { createdAt: 'desc' },
        take: 1,
      }),
      prisma.taskFlow.findMany({
        where: { simulationId },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.iaNode.findMany({
        where: { simulationId },
      }),
      prisma.iaEdge.findMany({
        where: { simulationId },
      }),
    ]);

    return NextResponse.json({
      userFlow: userFlows[0] || null,
      taskFlows,
      iaNodes,
      iaEdges,
    });
  } catch (error) {
    console.error('[FLOWS_GET]', error);
    // Return safe fallback instead of throwing 500 to keep UI stable
    return NextResponse.json({
      userFlow: null,
      taskFlows: [],
      iaNodes: [],
      iaEdges: [],
      error: 'Failed to fetch flows',
    }, { status: 200 });
  }
}
