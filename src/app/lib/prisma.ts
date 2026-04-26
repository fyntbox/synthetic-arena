import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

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
  return prisma;
}
