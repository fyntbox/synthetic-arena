import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';
import { getValidUserId } from '../../../lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { simulationId } = body;

    if (!simulationId) {
      return NextResponse.json({ error: 'simulationId is required' }, { status: 400 });
    }

    const userId = await getValidUserId();
    const filter = userId ? { simulationId, userId } : { simulationId };

    const userFlows = await prisma.userFlow.findMany({
      where: filter,
      orderBy: { createdAt: 'desc' },
      take: 1
    });

    if (userFlows.length === 0) {
      return NextResponse.json({ error: 'No user flows found to generate IA' }, { status: 400 });
    }

    const userFlow = userFlows[0];
    const steps = userFlow.steps as string[];

    // Clear existing IA
    await prisma.iaNode.deleteMany({ where: filter });
    await prisma.iaEdge.deleteMany({ where: filter });

    const nodesData: Array<{ label: string; type: string; tempId: string }> = [];
    const edgesData: Array<{ sourceTempId: string; targetTempId: string; label: string }> = [];

    // Create User Flow Nodes (Main IA structure)
    let prevUserNodeTempId: string | null = null;
    steps.forEach((step, index) => {
      const tempId = `user-step-${index}`;
      nodesData.push({ label: step, type: 'page', tempId });
      
      if (prevUserNodeTempId) {
        edgesData.push({ sourceTempId: prevUserNodeTempId, targetTempId: tempId, label: 'navigates' });
      }
      prevUserNodeTempId = tempId;
    });

    // Persist to DB
    const createdNodes = await Promise.all(
      nodesData.map(async (n) => {
        const node = await prisma.iaNode.create({
          data: {
            simulationId,
            userId,
            label: n.label,
            type: n.type,
            metadata: {}
          }
        });
        return { ...node, tempId: n.tempId };
      })
    );

    // Map tempIds to real UUIDs for edges
    const tempIdToUuid = createdNodes.reduce((acc, node) => {
      acc[node.tempId] = node.id;
      return acc;
    }, {} as Record<string, string>);

    const createdEdges = await Promise.all(
      edgesData.map(e => prisma.iaEdge.create({
        data: {
          simulationId,
          userId,
          source: tempIdToUuid[e.sourceTempId],
          target: tempIdToUuid[e.targetTempId],
          label: e.label
        }
      }))
    );

    return NextResponse.json({
      nodes: createdNodes,
      edges: createdEdges
    });
  } catch (error) {
    console.error('[IA_GENERATE]', error);
    return NextResponse.json({ error: 'Failed to generate IA' }, { status: 500 });
  }
}
