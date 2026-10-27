import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id === 'undefined' || id === 'null' || !UUID_REGEX.test(id)) {
    return NextResponse.json({ error: 'Strategy not found' }, { status: 404 });
  }
  try {
    const strategy = await prisma.strategy.findUnique({
      where: { id },
      include: {
        goals: true,
        opportunities: true,
        ideas: true,
        principles: true,
      },
    });

    if (!strategy) {
      return NextResponse.json({ error: 'Strategy not found' }, { status: 404 });
    }

    return NextResponse.json({ strategy });
  } catch (error) {
    console.error('[STRATEGY_GET]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
