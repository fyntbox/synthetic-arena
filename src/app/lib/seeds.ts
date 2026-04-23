import { getPrisma, isPrismaConfigured } from './prisma';

export async function uploadRawData(source: string | null, content: string, metadata: any = {}) {
  if (!isPrismaConfigured()) return null;
  try {
    const prisma = getPrisma();
    return await prisma.rawData.create({
      data: { source, content, metadata }
    });
  } catch (error: any) {
    console.error('[DB] uploadRawData error:', error.message);
    return null;
  }
}

export async function getRawData() {
  if (!isPrismaConfigured()) return [];
  try {
    const prisma = getPrisma();
    return await prisma.rawData.findMany({ orderBy: { createdAt: 'desc' } });
  } catch (error: any) {
    console.error('[DB] getRawData error:', error.message);
    return [];
  }
}

export interface RealitySeedInput {
  content: string;
  tags?: any;
  domain?: string;
  source?: string;
  qualityScore?: number;
  confidenceScore?: number;
  weight?: number;
}

export async function createRealitySeed(data: RealitySeedInput) {
  if (!isPrismaConfigured()) return null;
  try {
    const prisma = getPrisma();
    return await prisma.realitySeed.create({
      data: {
        content: data.content,
        tags: data.tags || {},
        domain: data.domain,
        source: data.source,
        qualityScore: data.qualityScore,
        confidenceScore: data.confidenceScore,
        weight: data.weight || 1.0,
      }
    });
  } catch (error: any) {
    console.error('[DB] createRealitySeed error:', error.message);
    return null;
  }
}

export async function getRealitySeeds() {
  if (!isPrismaConfigured()) return [];
  try {
    const prisma = getPrisma();
    return await prisma.realitySeed.findMany({ orderBy: { createdAt: 'desc' } });
  } catch (error: any) {
    console.error('[DB] getRealitySeeds error:', error.message);
    return [];
  }
}

export async function updateRealitySeed(id: string, data: Partial<RealitySeedInput>) {
  if (!isPrismaConfigured()) return null;
  try {
    const prisma = getPrisma();
    return await prisma.realitySeed.update({
      where: { id },
      data
    });
  } catch (error: any) {
    console.error('[DB] updateRealitySeed error:', error.message);
    return null;
  }
}

export async function deleteRealitySeed(id: string) {
  if (!isPrismaConfigured()) return null;
  try {
    const prisma = getPrisma();
    return await prisma.realitySeed.delete({
      where: { id }
    });
  } catch (error: any) {
    console.error('[DB] deleteRealitySeed error:', error.message);
    return null;
  }
}

export async function retrieveSeeds(inputTags: any, limit: number = 10) {
  if (!isPrismaConfigured()) return [];
  try {
    const prisma = getPrisma();
    const allSeeds = await prisma.realitySeed.findMany({
      orderBy: { weight: 'desc' }
    });

    // Filtering logic
    const inputVals = Object.values(inputTags || {}).flatMap((v: any) => 
      Array.isArray(v) ? v.map(i => String(i).toLowerCase()) : [String(v).toLowerCase()]
    );

    const scoredSeeds = allSeeds.map(seed => {
      let score = 0;
      if (inputVals.length > 0) {
        const seedTags = seed.tags as Record<string, any> || {};
        const seedVals = Object.values(seedTags).flatMap((v: any) => 
          Array.isArray(v) ? v.map(i => String(i).toLowerCase()) : [String(v).toLowerCase()]
        );
        const matchCount = inputVals.filter(v => seedVals.includes(v)).length;
        score = matchCount;
      } else {
        score = 1; // if no tags provided, return by highest weight
      }
      
      const freshnessFactor = 1.0; // Decay logic can be applied based on createdAt
      const finalScore = seed.weight * (seed.qualityScore || 1) * score * freshnessFactor;
      return { ...seed, _finalScore: finalScore, _matches: score };
    });

    return scoredSeeds
      .filter(s => s._matches > 0 || Object.keys(inputTags || {}).length === 0)
      .sort((a, b) => b._finalScore - a._finalScore)
      .slice(0, limit);

  } catch (error: any) {
    console.error('[DB] retrieveSeeds error:', error.message);
    return [];
  }
}
