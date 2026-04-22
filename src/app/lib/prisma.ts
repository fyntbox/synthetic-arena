import { PrismaClient } from '@prisma/client';

let prisma: PrismaClient | null = null;

/**
 * Checks if the Prisma DATABASE_URL environment variable is configured.
 * Used for graceful degradation in API routes.
 */
export function isPrismaConfigured(): boolean {
  return !!process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('postgresql://');
}

/**
 * Returns a singleton PrismaClient instance.
 */
export function getPrisma(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient();
  }
  return prisma;
}
