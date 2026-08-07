import { NextRequest, NextResponse } from 'next/server';
import { getPrisma, isPrismaConfigured } from '@/app/lib/prisma';

export const dynamic = 'force-dynamic';

/**
 * GET /api/simulations
 * Returns a list of all non-deleted simulations with their related personas and chat histories.
 * Maps DB fields back to the frontend Simulation shape so state is fully restored on refresh.
 */
export async function GET() {
  try {
    if (!isPrismaConfigured()) {
      return NextResponse.json({ simulations: [] });
    }

    const prisma = getPrisma();
    const simulations = await prisma.simulation.findMany({
      where: {
        status: { not: 'deleted' }
      },
      orderBy: { startedAt: 'desc' },
      include: {
        session: {
          include: {
            personas: {
              where: { status: { not: 'deleted' } }
            },
            messages: {
              orderBy: { createdAt: 'asc' }
            }
          }
        }
      },
      take: 20
    });

    // Transform into the frontend Simulation type with FULL persona mapping
    const formattedSimulations = simulations.map((sim: any) => {
      // Map DB persona rows back to the frontend Persona interface
      const personas = (sim.session?.personas || []).map((p: any) => ({
        id: p.id,
        name: p.name,
        archetype: p.archetype,
        age: p.age || 30,
        avatar: p.avatar || '🧑',
        goals: Array.isArray(p.goals) ? p.goals : [],
        frustrations: Array.isArray(p.frustrations) ? p.frustrations : [],
        techComfort: p.traits?.techComfort ?? 5,
        behavioralBiases: p.traits?.behavioralBiases ?? [],
        background: p.background || p.traits?.background || '',
        personality: p.personality || p.traits?.personality || '',
        role: p.role || 'User',
        responsibilities: Array.isArray(p.responsibilities) ? p.responsibilities : [],
        technicalInterests: Array.isArray(p.technicalInterests) ? p.technicalInterests : [],
        empathyMap: p.empathyMap || {},
      }));

      // Build chatHistories keyed by personaId
      const chatHistories: Record<string, any[]> = {};
      for (const msg of (sim.session?.messages || [])) {
        if (!msg.personaId) continue;
        if (!chatHistories[msg.personaId]) chatHistories[msg.personaId] = [];
        chatHistories[msg.personaId].push({
          id: msg.id,
          role: msg.role,
          content: msg.content,
          timestamp: msg.createdAt.toISOString(),
          personaId: msg.personaId,
          personaName: msg.personaName || personas.find((p: any) => p.id === msg.personaId)?.name
        });
      }

      return {
        id: sim.id,
        sessionId: sim.sessionId,
        featureInput: sim.featureInput || {},
        personas,
        chatHistories,
        createdAt: sim.startedAt.toISOString(),
        status: sim.status === 'deleted' ? 'complete' : sim.status,
      };
    });

    return NextResponse.json({ simulations: formattedSimulations });
  } catch (error) {
    console.error('[SIMULATIONS_GET]', error);
    return NextResponse.json({ simulations: [] });
  }
}
