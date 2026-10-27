import { NextRequest, NextResponse } from 'next/server';
import { getPrisma } from '../../../lib/prisma';

export const dynamic = 'force-dynamic';

/**
 * PATCH /api/simulation/[id]
 * Updates simulation fields (status, isSynthesized, etc.)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { isSynthesized, status } = await request.json();
    const { id } = await params;

    const prisma = getPrisma();
    const updatedSimulation = await prisma.simulation.update({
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

/**
 * GET /api/simulation/[id]
 * Fetches a single simulation with agents
 */
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id || id === 'undefined' || id === 'null' || !UUID_REGEX.test(id)) {
      return NextResponse.json({ error: 'Simulation not found' }, { status: 404 });
    }
    const prisma = getPrisma();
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

/**
 * DELETE /api/simulation/[id]
 * Soft-deletes a simulation by setting status to 'deleted'
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const prisma = getPrisma();

    await prisma.simulation.update({
      where: { id },
      data: { status: 'deleted' },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete simulation:', error);
    return NextResponse.json({ error: 'Failed to delete simulation' }, { status: 500 });
  }
}
