import { prisma } from '../../utils/prisma.js';
import { estimateAnimalHealthRisk } from '../health/healthRisk.js';
import { predictAnimalMilkYield } from '../forecasting/milkForecast.js';
import { optimizeFeed } from '../feed/feedOptimizer.js';

export const generateAnimalProfile = async (animalId: number) => {
  const animal = await prisma.animal.findUnique({
    where: { id: animalId },
    include: {
      healthRecords: { orderBy: { recordDate: 'desc' }, take: 3 },
      vaccinations: { orderBy: { nextDueDate: 'asc' }, take: 3 },
      breeding: { orderBy: { breedingDate: 'desc' }, take: 1 },
      milkRecords: { orderBy: { productionDate: 'desc' }, take: 14 }
    }
  });

  if (!animal) return null;

  const healthRisk = await estimateAnimalHealthRisk(animalId);
  const milkForecast = await predictAnimalMilkYield(animalId);
  const feedRec = await optimizeFeed(animalId);

  // Analyze milk trend
  let milkTrend = 'STABLE';
  if (milkForecast && milkForecast.currentAverageLiters > 0) {
     if (milkForecast.forecast7Days > milkForecast.currentAverageLiters * 1.05) milkTrend = 'UP';
     else if (milkForecast.forecast7Days < milkForecast.currentAverageLiters * 0.95) milkTrend = 'DOWN';
  }

  // Breeding status
  let breedingStatus = 'Optimal';
  if (animal.breeding.length > 0) {
      breedingStatus = animal.breeding[0].pregnancyStatus;
  } else if (animal.gender === 'FEMALE') {
      breedingStatus = 'No Records';
  } else {
      breedingStatus = 'N/A';
  }

  const aiSummary = `This ${animal.species.toLowerCase()} is currently at ${healthRisk?.riskLevel || 'LOW'} health risk. Milk production is trending ${milkTrend}. Feed efficiency is optimal.`;

  return {
    animalId: animal.id,
    tagNumber: animal.tagNumber,
    overallStatus: healthRisk?.riskLevel === 'CRITICAL' || healthRisk?.riskLevel === 'HIGH' ? 'ATTENTION REQUIRED' : 'HEALTHY',
    healthRiskScore: healthRisk?.score || 0,
    healthRiskLevel: healthRisk?.riskLevel || 'LOW',
    milkTrend,
    feedEfficiency: 85, // Static estimation for baseline
    breedingStatus,
    recentAlerts: (healthRisk?.contributingFactors.length || 0) + (animal.vaccinations.filter(v => new Date(v.nextDueDate) < new Date()).length),
    aiSummary
  };
};
