/**
 * Extended Database Module
 *
 * CRUD operations for the 8 extended tables using Prisma Client
 *
 * All functions gracefully degrade when Prisma is not configured.
 */

import { getPrisma, isPrismaConfigured } from './prisma';

// ============================================
// 👤 USERS
// ============================================

export async function createUser(email?: string, name?: string): Promise<any | null> {
  if (!isPrismaConfigured()) return null;
  try {
    const prisma = getPrisma();
    const user = await prisma.user.create({
      data: { email: email || null, name: name || null },
    });
    return user;
  } catch (error: any) {
    console.error('[DB] createUser error:', error.message);
    return null;
  }
}

export async function getUserByEmail(email: string): Promise<any | null> {
  if (!isPrismaConfigured()) return null;
  try {
    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { email },
    });
    return user;
  } catch (error: any) {
    console.error('[DB] getUserByEmail error:', error.message);
    return null;
  }
}

// ============================================
// 🧪 SIMULATIONS
// ============================================

export interface SimulationConfig {
  agentCount: number;
  temperature: number;
  maxTurns: number;
  model: string;
}

export async function createSimulationRecord(
  sessionId: string,
  mode: 'solo' | 'group' | 'scenario',
  config: SimulationConfig
): Promise<any | null> {
  if (!isPrismaConfigured()) return null;
  try {
    const prisma = getPrisma();
    const sim = await prisma.simulation.create({
      data: { sessionId, mode, config: config as any, status: 'active' },
    });
    return sim;
  } catch (error: any) {
    console.error('[DB] createSimulation error:', error.message);
    return null;
  }
}

export async function completeSimulation(
  simulationId: string,
  status: 'completed' | 'failed' = 'completed'
): Promise<any | null> {
  if (!isPrismaConfigured()) return null;
  try {
    const prisma = getPrisma();
    const sim = await prisma.simulation.update({
      where: { id: simulationId },
      data: { status, endedAt: new Date() },
    });
    return sim;
  } catch (error: any) {
    console.error('[DB] completeSimulation error:', error.message);
    return null;
  }
}

export async function getSimulation(simulationId: string): Promise<any | null> {
  if (!isPrismaConfigured()) return null;
  try {
    const prisma = getPrisma();
    const sim = await prisma.simulation.findUnique({
      where: { id: simulationId },
    });
    return sim;
  } catch (error: any) {
    console.error('[DB] getSimulation error:', error.message);
    return null;
  }
}

export async function getSimulationsBySession(sessionId: string): Promise<any[]> {
  if (!isPrismaConfigured()) return [];
  try {
    const prisma = getPrisma();
    const sims = await prisma.simulation.findMany({
      where: { sessionId },
      orderBy: { startedAt: 'desc' },
    });
    return sims;
  } catch (error: any) {
    console.error('[DB] getSimulationsBySession error:', error.message);
    return [];
  }
}

// ============================================
// 📊 INSIGHTS (Persistent)
// ============================================

export async function saveInsight(
  sessionId: string,
  simulationId: string | null,
  insightData: {
    summary?: string;
    painPoints: Record<string, unknown>[];
    featureRequests: Record<string, unknown>[];
    sentimentSummary: Record<string, unknown>;
    keyObjections: Record<string, unknown>[];
    overallConfidence: number;
  }
): Promise<any | null> {
  if (!isPrismaConfigured()) return null;
  try {
    const prisma = getPrisma();
    const insight = await prisma.insight.create({
      data: {
        sessionId,
        simulationId,
        summary: insightData.summary || null,
        painPoints: insightData.painPoints as any,
        featureRequests: insightData.featureRequests as any,
        sentiment: insightData.sentimentSummary as any,
        keyObjections: insightData.keyObjections as any,
        confidence: { overall: insightData.overallConfidence } as any,
      },
    });
    return insight;
  } catch (error: any) {
    console.error('[DB] saveInsight error:', error.message);
    return null;
  }
}

export async function getInsightsBySession(sessionId: string): Promise<any[]> {
  if (!isPrismaConfigured()) return [];
  try {
    const prisma = getPrisma();
    const insights = await prisma.insight.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'desc' },
    });
    return insights;
  } catch (error: any) {
    console.error('[DB] getInsightsBySession error:', error.message);
    return [];
  }
}

// ============================================
// 🔗 AGENT INTERACTIONS
// ============================================

type InteractionType = 'agree' | 'disagree' | 'influence' | 'challenge' | 'support';

export async function logInteraction(
  sessionId: string,
  simulationId: string | null,
  fromPersonaId: string,
  toPersonaId: string,
  interactionType: InteractionType,
  weight: number = 1.0,
  context?: string
): Promise<any | null> {
  if (!isPrismaConfigured()) return null;
  try {
    const prisma = getPrisma();
    const interaction = await prisma.agentInteraction.create({
      data: {
        sessionId,
        simulationId,
        fromPersonaId,
        toPersonaId,
        interactionType,
        weight,
        context,
      },
    });
    return interaction;
  } catch (error: any) {
    console.error('[DB] logInteraction error:', error.message);
    return null;
  }
}

export async function logInteractionsBatch(
  interactions: Array<{
    session_id: string;
    simulation_id: string | null;
    from_persona_id: string;
    to_persona_id: string;
    interaction_type: InteractionType;
    weight: number;
    context?: string;
  }>
): Promise<any[]> {
  if (!isPrismaConfigured()) return [];
  try {
    const prisma = getPrisma();
    const data = interactions.map(i => ({
      sessionId: i.session_id,
      simulationId: i.simulation_id,
      fromPersonaId: i.from_persona_id,
      toPersonaId: i.to_persona_id,
      interactionType: i.interaction_type,
      weight: i.weight,
      context: i.context,
    }));
    await prisma.agentInteraction.createMany({ data });
    
    // Quick returning without full DB fetch
    return data;
  } catch (error: any) {
    console.error('[DB] logInteractionsBatch error:', error.message);
    return [];
  }
}

export async function getInteractionsBySimulation(simulationId: string): Promise<any[]> {
  if (!isPrismaConfigured()) return [];
  try {
    const prisma = getPrisma();
    const inters = await prisma.agentInteraction.findMany({
      where: { simulationId },
      orderBy: { createdAt: 'asc' },
    });
    return inters;
  } catch (error: any) {
    console.error('[DB] getInteractionsBySimulation error:', error.message);
    return [];
  }
}

// ============================================
// 🧾 PROMPT VERSIONS
// ============================================

export type PromptType = 'persona_generation' | 'chat' | 'focus_group' | 'insight' | 'memory_extractor';

export async function createPromptVersion(
  type: PromptType,
  content: string,
  metadata?: Record<string, unknown>
): Promise<any | null> {
  if (!isPrismaConfigured()) return null;
  try {
    const prisma = getPrisma();

    // Deactivate the current active prompt for this type
    await prisma.promptVersion.updateMany({
      where: { type, isActive: true },
      data: { isActive: false },
    });

    const existing = await prisma.promptVersion.findFirst({
      where: { type },
      orderBy: { version: 'desc' },
      select: { version: true },
    });

    const nextVersion = (existing?.version || 0) + 1;

    const pv = await prisma.promptVersion.create({
      data: {
        type,
        content,
        version: nextVersion,
        isActive: true,
        metadata: (metadata || {}) as any,
      },
    });
    return pv;
  } catch (error: any) {
    console.error('[DB] createPromptVersion error:', error.message);
    return null;
  }
}

export async function getActivePrompt(type: PromptType): Promise<any | null> {
  if (!isPrismaConfigured()) return null;
  try {
    const prisma = getPrisma();
    const pv = await prisma.promptVersion.findFirst({
      where: { type, isActive: true },
    });
    return pv;
  } catch (error: any) {
    console.error('[DB] getActivePrompt error:', error.message);
    return null;
  }
}

export async function getPromptVersions(type: PromptType): Promise<any[]> {
  if (!isPrismaConfigured()) return [];
  try {
    const prisma = getPrisma();
    const pvs = await prisma.promptVersion.findMany({
      where: { type },
      orderBy: { version: 'desc' },
    });
    return pvs;
  } catch (error: any) {
    console.error('[DB] getPromptVersions error:', error.message);
    return [];
  }
}

// ============================================
// 🔍 LOGS
// ============================================

export type LogEvent = 'llm_request' | 'llm_response' | 'error' | 'moderation_flag'
  | 'memory_extraction' | 'insight_generation' | 'evaluation';

export async function createLog(
  event: LogEvent,
  payload: Record<string, unknown>,
  options?: {
    sessionId?: string;
    simulationId?: string;
    latencyMs?: number;
    promptVersionId?: string;
  }
): Promise<any | null> {
  if (!isPrismaConfigured()) return null;
  try {
    const prisma = getPrisma();
    const log = await prisma.log.create({
      data: {
        event,
        payload: payload as any,
        sessionId: options?.sessionId || null,
        simulationId: options?.simulationId || null,
        latencyMs: options?.latencyMs || null,
        promptVersionId: options?.promptVersionId || null,
      },
    });
    return log;
  } catch (error: any) {
    console.error('[DB] createLog error:', error.message);
    return null;
  }
}

export async function getLogsBySession(sessionId: string, limit: number = 50): Promise<any[]> {
  if (!isPrismaConfigured()) return [];
  try {
    const prisma = getPrisma();
    const logs = await prisma.log.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return logs;
  } catch (error: any) {
    console.error('[DB] getLogsBySession error:', error.message);
    return [];
  }
}

// ============================================
// 💰 USAGE
// ============================================

export async function recordUsage(
  model: string,
  inputTokens: number,
  outputTokens: number,
  cost: number,
  options?: {
    sessionId?: string;
    simulationId?: string;
    endpoint?: string;
  }
): Promise<any | null> {
  if (!isPrismaConfigured()) return null;
  try {
    const prisma = getPrisma();
    const usage = await prisma.usage.create({
      data: {
        model,
        inputTokens,
        outputTokens,
        totalTokens: inputTokens + outputTokens,
        cost,
        sessionId: options?.sessionId || null,
        simulationId: options?.simulationId || null,
        endpoint: options?.endpoint || null,
      },
    });
    return usage;
  } catch (error: any) {
    console.error('[DB] recordUsage error:', error.message);
    return null;
  }
}

export async function getUsageBySession(sessionId: string): Promise<any[]> {
  if (!isPrismaConfigured()) return [];
  try {
    const prisma = getPrisma();
    const usage = await prisma.usage.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'desc' },
    });
    return usage;
  } catch (error: any) {
    console.error('[DB] getUsageBySession error:', error.message);
    return [];
  }
}

export async function getUsageSummary(sessionId: string): Promise<{
  totalTokens: number;
  totalCost: number;
  requestCount: number;
}> {
  const rows = await getUsageBySession(sessionId);
  return {
    totalTokens: rows.reduce((sum, r) => sum + r.totalTokens, 0),
    totalCost: rows.reduce((sum, r) => sum + r.cost, 0),
    requestCount: rows.length,
  };
}

// ============================================
// 🧪 EVALUATIONS
// ============================================

export async function saveEvaluation(
  simulationId: string,
  scores: {
    personaId?: string;
    consistencyScore: number;
    realismScore: number;
    usefulnessScore: number;
    notes?: string;
    evaluatedBy?: string;
  }
): Promise<any | null> {
  if (!isPrismaConfigured()) return null;
  try {
    const prisma = getPrisma();
    const overallScore = (
      scores.consistencyScore * 0.35 +
      scores.realismScore * 0.35 +
      scores.usefulnessScore * 0.30
    );

    const evalRow = await prisma.evaluation.create({
      data: {
        simulationId,
        personaId: scores.personaId || null,
        consistencyScore: scores.consistencyScore,
        realismScore: scores.realismScore,
        usefulnessScore: scores.usefulnessScore,
        overallScore,
        notes: scores.notes || null,
        evaluatedBy: scores.evaluatedBy || 'auto',
      },
    });
    return evalRow;
  } catch (error: any) {
    console.error('[DB] saveEvaluation error:', error.message);
    return null;
  }
}

export async function getEvaluationsBySimulation(simulationId: string): Promise<any[]> {
  if (!isPrismaConfigured()) return [];
  try {
    const prisma = getPrisma();
    const evals = await prisma.evaluation.findMany({
      where: { simulationId },
      orderBy: { createdAt: 'desc' },
    });
    return evals;
  } catch (error: any) {
    console.error('[DB] getEvaluationsBySimulation error:', error.message);
    return [];
  }
}
