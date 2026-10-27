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
      return NextResponse.json({ prompts: [], record: null });
    }

    const prompts = await prisma.designPrompt.findMany({
      where: { simulationId },
      orderBy: { createdAt: 'asc' },
    });

    const latest = prompts.length > 0 ? prompts[prompts.length - 1] : null;

    return NextResponse.json({ prompts, record: latest });
  } catch (error) {
    console.error('[DESIGN_PROMPTS_GET]', error);
    return NextResponse.json({ error: 'Failed to fetch design prompts' }, { status: 500 });
  }
}
