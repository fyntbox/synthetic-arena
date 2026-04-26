import { NextRequest, NextResponse } from 'next/server';
import { getPrisma } from '@/app/lib/prisma';

export const dynamic = 'force-dynamic';

/**
 * GET /api/simulations
 * Returns a list of all simulations with their related personas.
 */
export async function GET() {
  try {
    const prisma = getPrisma();
    const simulations = await prisma.simulation.findMany({
      orderBy: { startedAt: 'desc' },
      include: {
        session: {
          include: {
            personas: true,
            messages: true
          }
        }
      },
      take: 20
    });

    // Transform into the frontend Simulation type
    const formattedSimulations = simulations.map((sim: any) => ({
      id: sim.id,
      sessionId: sim.sessionId,
      featureInput: sim.featureInput,
      personas: sim.session.personas,
      chatHistories: sim.session.messages.reduce((acc: any, msg: any) => {
        if (!msg.personaId) return acc;
        if (!acc[msg.personaId]) acc[msg.personaId] = [];
        acc[msg.personaId].push({
          id: msg.id,
          role: msg.role,
          content: msg.content,
          timestamp: msg.createdAt.toISOString(),
          personaId: msg.personaId,
          personaName: sim.session.personas.find((p: any) => p.id === msg.personaId)?.name
        });
        return acc;
      }, {} as Record<string, any[]>),
      createdAt: sim.startedAt.toISOString(),
      status: sim.status
    }));

    return NextResponse.json({ simulations: formattedSimulations });
  } catch (error) {
    console.error('[SIMULATIONS_GET]', error);
    return NextResponse.json({ error: 'Failed to fetch simulations' }, { status: 500 });
  }
}
