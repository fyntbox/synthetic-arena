import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { isSynthesized, status } = await request.json();
    const { id } = await params;

    const updatedSimulation = await (prisma.simulation as any).update({
      where: { id },
      data: {
        ...(isSynthesized !== undefined && { isSynthesized }),
        ...(status !== undefined && { status }),
      },
    });

    return NextResponse.json(updatedSimulation);
  } catch (error) {
    console.error('Failed to update simulation:', error);
    return NextResponse.json({ error: 'Failed to update simulation' }, { status: 500 });
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const simulation = await prisma.simulation.findUnique({
      where: { id },
      include: {
        simulationAgents: {
          include: {
            persona: true
          }
        }
      }
    });

    if (!simulation) {
      return NextResponse.json({ error: 'Simulation not found' }, { status: 404 });
    }

    return NextResponse.json(simulation);
  } catch (error) {
    console.error('Failed to fetch simulation:', error);
    return NextResponse.json({ error: 'Failed to fetch simulation' }, { status: 500 });
  }
}
