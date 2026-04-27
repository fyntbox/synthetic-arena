import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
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
