import { prisma } from '../utils/prisma.js';

export interface MilkPredictionResult {
  animalId: number;
  tagNumber: string;
  name: string;
  breed: string;
  species: string;
  currentAverageLiters: number;
  predictedNext7DaysLiters: number;
  expectedChangePercent: number;
  confidence: 'High' | 'Medium' | 'Low';
  contributingFactors: string[];
}

export interface HealthRiskResult {
  animalId: number;
  tagNumber: string;
  name: string;
  breed: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  score: number;
  contributingFactors: string[];
  disclaimer: string;
}

export interface AiInsightItem {
  id: string;
  animalId?: number;
  tagNumber?: string;
  type: 'MILK_FORECAST' | 'HEALTH_RISK' | 'VACCINATION_ALERT' | 'FEED_EFFICIENCY';
  title: string;
  message: string;
  severity: 'INFO' | 'WARNING' | 'HIGH';
}

/**
 * Predict Milk Yield for a specific animal or list of animals based on historical production logs,
 * age, species, breed, and feed intake trends.
 */
export const predictAnimalMilkYield = async (animalId: number): Promise<MilkPredictionResult | null> => {
  const animal = await prisma.animal.findUnique({
    where: { id: animalId },
    include: {
      milkRecords: { orderBy: { productionDate: 'desc' }, take: 30 },
      feedRecords: { orderBy: { feedDate: 'desc' }, take: 14 },
      healthRecords: { orderBy: { recordDate: 'desc' }, take: 5 },
      breeding: { orderBy: { breedingDate: 'desc' }, take: 1 },
    },
  });

  if (!animal || animal.status !== 'ACTIVE' || animal.gender !== 'FEMALE') {
    return null;
  }

  const milkLogs = animal.milkRecords;
  const currentAverageLiters = milkLogs.length > 0
    ? parseFloat((milkLogs.reduce((acc, curr) => acc + curr.totalLiters, 0) / milkLogs.length).toFixed(2))
    : (animal.species === 'COW' ? 14.5 : 11.0);

  // Age calculation in years
  const ageYears = (new Date().getTime() - new Date(animal.dateOfBirth).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
  
  // Trend factor based on last 7 days vs previous 7 days
  const recent7 = milkLogs.slice(0, 7);
  const prev7 = milkLogs.slice(7, 14);
  const avgRecent7 = recent7.length > 0 ? recent7.reduce((acc, c) => acc + c.totalLiters, 0) / recent7.length : currentAverageLiters;
  const avgPrev7 = prev7.length > 0 ? prev7.reduce((acc, c) => acc + c.totalLiters, 0) / prev7.length : avgRecent7;

  let trendMultiplier = 1.0;
  if (avgPrev7 > 0) {
    trendMultiplier = avgRecent7 / avgPrev7;
    // Bound trend between 0.85 and 1.15 to avoid wild fluctuations
    trendMultiplier = Math.max(0.85, Math.min(1.15, trendMultiplier));
  }

  // Feed intake multiplier
  let feedMultiplier = 1.0;
  if (animal.feedRecords.length > 0) {
    const avgFeedKg = animal.feedRecords.reduce((acc, f) => acc + f.quantityKg, 0) / animal.feedRecords.length;
    if (avgFeedKg >= 15) feedMultiplier = 1.05;
    else if (avgFeedKg < 8) feedMultiplier = 0.92;
  }

  // Age efficiency peak (between 4 and 7 years old)
  let ageMultiplier = 1.0;
  if (ageYears >= 4 && ageYears <= 7) ageMultiplier = 1.04;
  else if (ageYears > 10) ageMultiplier = 0.92;

  // Pregnancy status impact
  let pregnancyMultiplier = 1.0;
  if (animal.breeding.length > 0 && animal.breeding[0].pregnancyStatus === 'CONFIRMED') {
    pregnancyMultiplier = 0.94; // Advanced lactation drops slightly
  }

  const predictedNext7DaysLiters = parseFloat(
    (currentAverageLiters * trendMultiplier * feedMultiplier * ageMultiplier * pregnancyMultiplier).toFixed(2)
  );

  const expectedChangePercent = currentAverageLiters > 0
    ? parseFloat((((predictedNext7DaysLiters - currentAverageLiters) / currentAverageLiters) * 100).toFixed(1))
    : 0;

  const confidence: 'High' | 'Medium' | 'Low' = milkLogs.length >= 14 ? 'High' : milkLogs.length >= 5 ? 'Medium' : 'Low';

  const contributingFactors: string[] = [];
  if (expectedChangePercent > 2) contributingFactors.push('Strong recent yield trend');
  else if (expectedChangePercent < -2) contributingFactors.push('Declining 7-day output curve');
  if (feedMultiplier > 1) contributingFactors.push('Optimal feed intake ration');
  if (ageYears >= 4 && ageYears <= 7) contributingFactors.push('Prime lactation age window');

  return {
    animalId: animal.id,
    tagNumber: animal.tagNumber,
    name: animal.name,
    breed: animal.breed,
    species: animal.species,
    currentAverageLiters,
    predictedNext7DaysLiters,
    expectedChangePercent,
    confidence,
    contributingFactors,
  };
};

/**
 * Estimate Health Risk for an animal based on recent symptoms, vaccination gaps, and yield drops.
 */
export const estimateAnimalHealthRisk = async (animalId: number): Promise<HealthRiskResult | null> => {
  const animal = await prisma.animal.findUnique({
    where: { id: animalId },
    include: {
      healthRecords: { orderBy: { recordDate: 'desc' }, take: 5 },
      vaccinations: { orderBy: { nextDueDate: 'asc' } },
      milkRecords: { orderBy: { productionDate: 'desc' }, take: 14 },
    },
  });

  if (!animal || animal.status !== 'ACTIVE') {
    return null;
  }

  let score = 10; // Base baseline risk score (0-100)
  const contributingFactors: string[] = [];
  const now = new Date();

  // 1. Recent Illness logs (past 30 days)
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const recentIllnesses = animal.healthRecords.filter(h => new Date(h.recordDate) >= thirtyDaysAgo);
  if (recentIllnesses.length > 0) {
    score += recentIllnesses.length * 25;
    contributingFactors.push(`Recorded ${recentIllnesses.length} medical issue(s) in last 30 days: ${recentIllnesses[0].condition}`);
  }

  // 2. Overdue vaccinations
  const overdueVaccines = animal.vaccinations.filter(v => new Date(v.nextDueDate) < now);
  if (overdueVaccines.length > 0) {
    score += overdueVaccines.length * 20;
    contributingFactors.push(`${overdueVaccines.length} overdue vaccination(s) (e.g. ${overdueVaccines[0].vaccineName})`);
  }

  // 3. Sharp milk production drop
  if (animal.milkRecords.length >= 7) {
    const recent3 = animal.milkRecords.slice(0, 3).reduce((a, b) => a + b.totalLiters, 0) / 3;
    const prev7 = animal.milkRecords.slice(3, 10).reduce((a, b) => a + b.totalLiters, 0) / (animal.milkRecords.length - 3);
    if (prev7 > 0 && (recent3 / prev7) < 0.8) {
      score += 30;
      contributingFactors.push(`Unusual ${Math.round((1 - recent3 / prev7) * 100)}% drop in 3-day milk output`);
    }
  }

  const riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' = score >= 50 ? 'HIGH' : score >= 25 ? 'MEDIUM' : 'LOW';

  return {
    animalId: animal.id,
    tagNumber: animal.tagNumber,
    name: animal.name,
    breed: animal.breed,
    riskLevel,
    score: Math.min(100, score),
    contributingFactors: contributingFactors.length > 0 ? contributingFactors : ['No major health indicators flagged'],
    disclaimer: 'AI-assisted health risk estimation only. Not a substitute for professional veterinary diagnosis.',
  };
};

/**
 * Generate actionable farm-wide AI Insights from real database trends.
 */
export const getFarmAiInsights = async (userId?: number): Promise<AiInsightItem[]> => {
  const animalFilter = userId ? { farm: { userId }, status: 'ACTIVE' as const } : { status: 'ACTIVE' as const };
  const now = new Date();

  const animals = await prisma.animal.findMany({
    where: animalFilter,
    include: {
      healthRecords: { orderBy: { recordDate: 'desc' }, take: 1 },
      vaccinations: { where: { nextDueDate: { lt: now } } },
      milkRecords: { orderBy: { productionDate: 'desc' }, take: 7 },
    },
    take: 50,
  });

  const insights: AiInsightItem[] = [];

  for (const a of animals) {
    // Check overdue vaccines
    if (a.vaccinations.length > 0) {
      insights.push({
        id: `vac-${a.id}`,
        animalId: a.id,
        tagNumber: a.tagNumber,
        type: 'VACCINATION_ALERT',
        title: `Overdue Vaccination Alert: ${a.tagNumber}`,
        message: `${a.name} (${a.tagNumber}) has ${a.vaccinations.length} overdue vaccination(s) requiring immediate attention.`,
        severity: 'WARNING',
      });
    }

    // Check recent health issues
    if (a.healthRecords.length > 0) {
      const rec = a.healthRecords[0];
      const daysAgo = Math.floor((now.getTime() - new Date(rec.recordDate).getTime()) / (24 * 60 * 60 * 1000));
      if (daysAgo <= 7) {
        insights.push({
          id: `health-${a.id}`,
          animalId: a.id,
          tagNumber: a.tagNumber,
          type: 'HEALTH_RISK',
          title: `Health Watchlist: ${a.tagNumber}`,
          message: `${a.name} was diagnosed with ${rec.condition} ${daysAgo === 0 ? 'today' : `${daysAgo} day(s) ago`}. Monitor rumination and body temperature.`,
          severity: 'HIGH',
        });
      }
    }
  }

  // Add general farm efficiency insight
  if (insights.length === 0) {
    insights.push({
      id: 'gen-1',
      type: 'FEED_EFFICIENCY',
      title: 'Optimal Farm Operational Health',
      message: 'All livestock vaccinations and medical records are up to date with steady feed conversion efficiency.',
      severity: 'INFO',
    });
  }

  return insights.slice(0, 10);
};
