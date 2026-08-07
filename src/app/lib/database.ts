/**
 * Database Helper Module
 *
 * Provides CRUD operations for the 4 core tables using Prisma Client
 *   - sessions   — simulation runs
 *   - personas   — agent profiles
 *   - messages   — conversation history
 *   - memory     — extracted long-term persona memory
 *
 * All functions gracefully degrade: when Prisma is not configured
 * (no DATABASE_URL), they return null / empty arrays so the app works in-memory.
 */

import { getPrisma, isPrismaConfigured } from './prisma';
import { Persona, ChatMessage } from './types';

// ============================================
// 🗂️ SESSIONS
// ============================================

export interface SessionRow {
  id: string;
  title: string;
  user_input: string;
  created_at: Date;
}

export async function createSession(
  id: string,
  title: string,
  userInput: string
): Promise<any | null> {
  if (!isPrismaConfigured()) return null;

  try {
    const prisma = getPrisma();
    const session = await prisma.session.create({
      data: {
        id,
        title,
        userInput,
      },
    });
    return session;
  } catch (error: any) {
    console.error('[DB] createSession error:', error.message);
    return null;
  }
}

export async function getSession(id: string): Promise<any | null> {
  if (!isPrismaConfigured()) return null;

  try {
    const prisma = getPrisma();
    const session = await prisma.session.findUnique({
      where: { id },
    });
    return session;
  } catch (error: any) {
    console.error('[DB] getSession error:', error.message);
    return null;
  }
}

// ============================================
// 👤 PERSONAS
// ============================================

export async function savePersonas(
  sessionId: string,
  personas: Persona[]
): Promise<any[] | null> {
  if (!isPrismaConfigured()) return null;

  try {
    const prisma = getPrisma();

    // Map Persona objects to Prisma shape
    const data = personas.map((p) => ({
      id: p.id,
      sessionId,
      name: p.name,
      archetype: p.archetype,
      age: p.age,
      avatar: p.avatar,
      traits: {
        techComfort: p.techComfort,
        behavioralBiases: p.behavioralBiases,
        background: p.background,
        personality: p.personality,
      } as any,
      goals: p.goals as any,
      frustrations: p.frustrations as any,
    }));

    await prisma.persona.createMany({
      data,
    });

    // Return the inserted personas
    const inserted = await prisma.persona.findMany({
      where: { sessionId, id: { in: personas.map((p) => p.id) } },
    });
    return inserted;
  } catch (error: any) {
    console.error('[DB] savePersonas error:', error.message);
    return null;
  }
}

export async function getPersonasBySession(
  sessionId: string
): Promise<any[] | null> {
  if (!isPrismaConfigured()) return null;

  try {
    const prisma = getPrisma();
    const personas = await prisma.persona.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
    });
    return personas;
  } catch (error: any) {
    console.error('[DB] getPersonasBySession error:', error.message);
    return null;
  }
}

// ============================================
// 💬 MESSAGES
// ============================================

export async function saveMessage(
  sessionId: string,
  message: ChatMessage,
  messageType: 'solo' | 'focus_group'
): Promise<any | null> {
  if (!isPrismaConfigured()) return null;

  try {
    const prisma = getPrisma();
    const msg = await prisma.message.create({
      data: {
        id: message.id,
        sessionId,
        personaId: message.personaId || null,
        role: message.role,
        content: message.content,
        personaName: message.personaName || null,
        messageType,
      },
    });
    return msg;
  } catch (error: any) {
    console.error('[DB] saveMessage error:', error.message);
    return null;
  }
}

export async function saveMessages(
  sessionId: string,
  messages: ChatMessage[],
  messageType: 'solo' | 'focus_group'
): Promise<any[] | null> {
  if (!isPrismaConfigured()) return null;

  try {
    const prisma = getPrisma();
    const data = messages.map((m) => ({
      id: m.id,
      sessionId,
      personaId: m.personaId || null,
      role: m.role,
      content: m.content,
      personaName: m.personaName || null,
      messageType,
    }));

    await prisma.message.createMany({
      data,
    });

    const inserted = await prisma.message.findMany({
      where: { sessionId, id: { in: messages.map((m) => m.id) } },
    });

    return inserted;
  } catch (error: any) {
    console.error('[DB] saveMessages error:', error.message);
    return null;
  }
}

export async function getRecentMessages(
  sessionId: string,
  personaId: string,
  limit: number = 10
): Promise<any[]> {
  if (!isPrismaConfigured()) return [];

  try {
    const prisma = getPrisma();
    const messages = await prisma.message.findMany({
      where: { sessionId, personaId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    // Reverse to chronological order
    return messages.reverse();
  } catch (error: any) {
    console.error('[DB] getRecentMessages error:', error.message);
    return [];
  }
}

export async function getFocusGroupMessages(
  sessionId: string
): Promise<any[]> {
  if (!isPrismaConfigured()) return [];

  try {
    const prisma = getPrisma();
    const messages = await prisma.message.findMany({
      where: { sessionId, messageType: 'focus_group' },
      orderBy: { createdAt: 'asc' },
    });
    return messages;
  } catch (error: any) {
    console.error('[DB] getFocusGroupMessages error:', error.message);
    return [];
  }
}

export async function getAllSessionMessages(
  sessionId: string
): Promise<any[]> {
  if (!isPrismaConfigured()) return [];

  try {
    const prisma = getPrisma();
    const messages = await prisma.message.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
    });
    return messages;
  } catch (error: any) {
    console.error('[DB] getAllSessionMessages error:', error.message);
    return [];
  }
}

// ============================================
// 🧠 MEMORY (Long-Term Persona Memory)
// ============================================

export async function saveMemory(
  personaId: string,
  sessionId: string,
  key: string,
  value: Record<string, unknown>
): Promise<any | null> {
  if (!isPrismaConfigured()) return null;

  try {
    const prisma = getPrisma();
    const mem = await prisma.memory.create({
      data: {
        personaId,
        sessionId,
        key,
        value: value as any,
      },
    });
    return mem;
  } catch (error: any) {
    console.error('[DB] saveMemory error:', error.message);
    return null;
  }
}

export async function getPersonaMemory(
  personaId: string
): Promise<any[]> {
  if (!isPrismaConfigured()) return [];

  try {
    const prisma = getPrisma();
    const mems = await prisma.memory.findMany({
      where: { personaId },
      orderBy: { createdAt: 'asc' },
    });
    return mems;
  } catch (error: any) {
    console.error('[DB] getPersonaMemory error:', error.message);
    return [];
  }
}

export async function getPersonaSessionMemory(
  personaId: string,
  sessionId: string
): Promise<any[]> {
  if (!isPrismaConfigured()) return [];

  try {
    const prisma = getPrisma();
    const mems = await prisma.memory.findMany({
      where: { personaId, sessionId },
      orderBy: { createdAt: 'asc' },
    });
    return mems;
  } catch (error: any) {
    console.error('[DB] getPersonaSessionMemory error:', error.message);
    return [];
  }
}
