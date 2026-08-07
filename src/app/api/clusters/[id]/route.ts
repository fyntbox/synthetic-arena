import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const cluster = await prisma.cluster.findUnique({
      where: { id },
      include: {
        quotes: true,
        agents: {
          include: { agent: true }
        }
      }
    });

    if (!cluster) {
      return NextResponse.json({ error: 'Cluster not found' }, { status: 404 });
    }

    return NextResponse.json({ cluster });
  } catch (error) {
    console.error('Failed to get cluster:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
