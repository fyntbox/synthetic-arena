import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    // Wake up connection
    await prisma.$queryRaw`SELECT 1`;
    
    let updatedPersona;
    let retries = 3;
    while (retries > 0) {
      try {
        updatedPersona = await prisma.persona.update({
          where: { id },
          data: { status: 'deleted' }
        });
        break;
      } catch (e) {
        retries--;
        if (retries === 0) throw e;
        await new Promise(res => setTimeout(res, 1000));
      }
    }

    return NextResponse.json({ success: true, persona: updatedPersona });
  } catch (error) {
    console.error(`Failed to soft-delete persona ${id}:`, error);
    return NextResponse.json({ error: 'Failed to delete persona' }, { status: 500 });
  }
}
