import { prisma } from '../../utils/prisma.js';
import { calculateConfidence, getConfidenceLabel } from '../utils/confidenceScore.js';

export interface MilkPredictionResult {
  animalId: number;
  tagNumber: string;
  name: string;
  currentAverageLiters: number;
  forecast7Days: number;
  forecast14Days: number;
  forecast30Days: number;
  lowerBound: number;
  upperBound: number;
  confidenceScore: number;
  confidenceLevel: 'High' | 'Medium' | 'Low';
  contributingFactors: string[];
}

export const predictAnimalMilkYield = async (animalId: number): Promise<MilkPredictionResult | null> => {
  const animal = await prisma.animal.findUnique({
    where: { id: animalId },
    include: {
      milkRecords: { orderBy: { productionDate: 'desc' }, take: 60 },
      feedRecords: { orderBy: { feedDate: 'desc' }, take: 14 },
    },
  });

  if (!animal || animal.status !== 'ACTIVE' || animal.gender !== 'FEMALE') {
    return null;
  }

  const milkLogs = animal.milkRecords;
  
  if (milkLogs.length < 5) {
    // Insufficient data handling requested in prompt Phase 4
    return null; 
  }

  const currentAverageLiters = parseFloat((milkLogs.reduce((acc, curr) => acc + curr.totalLiters, 0) / milkLogs.length).toFixed(2));
  const recent7 = milkLogs.slice(0, 7);
  const prev7 = milkLogs.slice(7, 14);
  const avgRecent7 = recent7.length > 0 ? recent7.reduce((acc, c) => acc + c.totalLiters, 0) / recent7.length : currentAverageLiters;
  const avgPrev7 = prev7.length > 0 ? prev7.reduce((acc, c) => acc + c.totalLiters, 0) / prev7.length : avgRecent7;

  let trendMultiplier = 1.0;
  if (avgPrev7 > 0) {
    trendMultiplier = avgRecent7 / avgPrev7;
    trendMultiplier = Math.max(0.85, Math.min(1.15, trendMultiplier));
  }

  const confidenceScore = calculateConfidence(milkLogs.length, 30);
  const confidenceLevel = getConfidenceLabel(confidenceScore);
  
  const baseForecast = currentAverageLiters * trendMultiplier;
  
  const forecast7Days = parseFloat(baseForecast.toFixed(2));
  const forecast14Days = parseFloat((baseForecast * 0.99).toFixed(2)); // slight degradation over time typical in lactation if not adjusting for pregnancy
  const forecast30Days = parseFloat((baseForecast * 0.97).toFixed(2));
  
  // bounds based on historical variance
  let variance = 0.1; 
  if (milkLogs.length >= 7) {
    const sorted = [...milkLogs].sort((a,b) => a.totalLiters - b.totalLiters);
    const min = sorted[0].totalLiters;
    const max = sorted[sorted.length-1].totalLiters;
    if (currentAverageLiters > 0) {
       variance = (max - min) / currentAverageLiters / 2;
       variance = Math.max(0.05, Math.min(0.2, variance));
    }
  }

  const lowerBound = parseFloat((forecast30Days * (1 - variance)).toFixed(2));
  const upperBound = parseFloat((forecast7Days * (1 + variance)).toFixed(2));

  const factors = [];
  if (trendMultiplier > 1.05) factors.push('Recent upward production trend');
  else if (trendMultiplier < 0.95) factors.push('Recent downward production trend');
  if (milkLogs.length < 14) factors.push('Limited historical data (less than 14 days)');

  return {
    animalId: animal.id,
    tagNumber: animal.tagNumber,
    name: animal.name,
    currentAverageLiters,
    forecast7Days,
    forecast14Days,
    forecast30Days,
    lowerBound,
    upperBound,
    confidenceScore,
    confidenceLevel,
    contributingFactors: factors.length > 0 ? factors : ['Stable historical production']
  };
};
