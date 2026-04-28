import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ simulationId: string }> }
) {
  try {
    const { simulationId } = await params;
    if (!simulationId) return NextResponse.json({ error: 'simulationId required' }, { status: 400 });

    const prompts = await prisma.designPrompt.findMany({
      where: { simulationId },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({ prompts });
  } catch (error) {
    console.error('[DESIGN_PROMPTS_GET]', error);
    return NextResponse.json({ error: 'Failed to fetch design prompts' }, { status: 500 });
  }
}
