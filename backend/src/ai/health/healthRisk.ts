import { prisma } from '../../utils/prisma.js';

export interface HealthRiskResult {
  animalId: number;
  tagNumber: string;
  name: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  score: number;
  contributingFactors: string[];
  recommendedAction: string;
}

export const estimateAnimalHealthRisk = async (animalId: number): Promise<HealthRiskResult | null> => {
  const animal = await prisma.animal.findUnique({
    where: { id: animalId },
    include: {
      healthRecords: { orderBy: { recordDate: 'desc' }, take: 10 },
      vaccinations: { orderBy: { nextDueDate: 'asc' } },
      milkRecords: { orderBy: { productionDate: 'desc' }, take: 14 },
      feedRecords: { orderBy: { feedDate: 'desc' }, take: 7 },
    },
  });

  if (!animal || animal.status !== 'ACTIVE') {
    return null;
  }

  let score = 0; 
  const contributingFactors: string[] = [];
  const now = new Date();

  // 1. Recent Illness logs
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const recentIllnesses = animal.healthRecords.filter(h => new Date(h.recordDate) >= thirtyDaysAgo);
  if (recentIllnesses.length > 0) {
    score += recentIllnesses.length * 20;
    contributingFactors.push(`Recent health issue: ${recentIllnesses[0].condition}`);
  }

  // 2. Overdue vaccinations
  const overdueVaccines = animal.vaccinations.filter(v => new Date(v.nextDueDate) < now);
  if (overdueVaccines.length > 0) {
    score += overdueVaccines.length * 15;
    contributingFactors.push(`${overdueVaccines.length} vaccination(s) overdue`);
  }

  // 3. Milk production drop
  if (animal.milkRecords.length >= 7) {
    const recent3 = animal.milkRecords.slice(0, 3).reduce((a, b) => a + b.totalLiters, 0) / 3;
    const prev7 = animal.milkRecords.slice(3, 10).reduce((a, b) => a + b.totalLiters, 0) / (animal.milkRecords.length - 3);
    if (prev7 > 0) {
      const drop = (1 - recent3 / prev7) * 100;
      if (drop > 15) {
        score += 25;
        contributingFactors.push(`Milk production decreased ${Math.round(drop)}%`);
      }
    }
  }

  // 4. Feed consumption drop
  if (animal.feedRecords.length >= 4) {
    const recent2 = animal.feedRecords.slice(0, 2).reduce((a, b) => a + b.quantityKg, 0) / 2;
    const prev5 = animal.feedRecords.slice(2, 7).reduce((a, b) => a + b.quantityKg, 0) / (animal.feedRecords.length - 2);
    if (prev5 > 0) {
       const drop = (1 - recent2 / prev5) * 100;
       if (drop > 10) {
          score += 20;
          contributingFactors.push(`Feed consumption decreased ${Math.round(drop)}%`);
       }
    }
  }

  score = Math.min(100, score);
  
  let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';
  let recommendedAction = 'Continue normal monitoring.';

  if (score >= 80) {
    riskLevel = 'CRITICAL';
    recommendedAction = 'Immediate veterinary inspection recommended.';
  } else if (score >= 50) {
    riskLevel = 'HIGH';
    recommendedAction = 'Veterinary inspection recommended.';
  } else if (score >= 25) {
    riskLevel = 'MEDIUM';
    recommendedAction = 'Monitor animal closely for next 48 hours.';
  }

  return {
    animalId: animal.id,
    tagNumber: animal.tagNumber,
    name: animal.name,
    riskLevel,
    score,
    contributingFactors: contributingFactors.length > 0 ? contributingFactors : ['No significant risk factors detected'],
    recommendedAction,
  };
};
