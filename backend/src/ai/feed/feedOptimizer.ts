import { prisma } from '../../utils/prisma.js';

export interface FeedRecommendationResult {
  animalId: number;
  tagNumber: string;
  name: string;
  currentProduction: number;
  recommendedGreenFodderKg: number;
  recommendedDryFodderKg: number;
  recommendedConcentrateKg: number;
  estimatedDailyCost: number;
  costDifference: number;
  isEstimate: boolean;
}

export const optimizeFeed = async (animalId: number): Promise<FeedRecommendationResult | null> => {
  const animal = await prisma.animal.findUnique({
    where: { id: animalId },
    include: {
      milkRecords: { orderBy: { productionDate: 'desc' }, take: 7 },
      feedRecords: { orderBy: { feedDate: 'desc' }, take: 7 },
    }
  });

  if (!animal || animal.status !== 'ACTIVE') {
    return null;
  }

  const avgMilk = animal.milkRecords.length > 0
    ? animal.milkRecords.reduce((acc, c) => acc + c.totalLiters, 0) / animal.milkRecords.length
    : (animal.species === 'COW' ? 12 : 8);

  const avgFeedCost = animal.feedRecords.length > 0
    ? animal.feedRecords.reduce((acc, c) => acc + c.cost, 0) / animal.feedRecords.length
    : 200; // default historical cost if none exists

  // Standard dairy feed calculation logic (rule of thumb)
  // Green fodder: 1.5 - 2% of body weight
  // Dry fodder: 1 - 1.5% of body weight
  // Concentrate: 1 kg per 2.5 Liters of milk (cow) or 1 kg per 2 Liters (buffalo), + 1-2kg maintenance
  const bodyWeight = animal.weight > 0 ? animal.weight : 400; // default 400kg
  
  const recommendedGreenFodderKg = parseFloat((bodyWeight * 0.015).toFixed(1));
  const recommendedDryFodderKg = parseFloat((bodyWeight * 0.01).toFixed(1));
  
  const concentrateRatio = animal.species === 'BUFFALO' ? 2 : 2.5;
  const maintenanceConcentrate = 1.5;
  const recommendedConcentrateKg = parseFloat(((avgMilk / concentrateRatio) + maintenanceConcentrate).toFixed(1));

  // Estimated costs
  // Green Fodder: ₹2/kg, Dry Fodder: ₹4/kg, Concentrate: ₹25/kg (configurable or assumed for estimation)
  const estimatedDailyCost = Math.round(
    (recommendedGreenFodderKg * 2) + 
    (recommendedDryFodderKg * 4) + 
    (recommendedConcentrateKg * 25)
  );

  const costDifference = estimatedDailyCost - avgFeedCost;

  return {
    animalId: animal.id,
    tagNumber: animal.tagNumber,
    name: animal.name,
    currentProduction: parseFloat(avgMilk.toFixed(2)),
    recommendedGreenFodderKg,
    recommendedDryFodderKg,
    recommendedConcentrateKg,
    estimatedDailyCost,
    costDifference,
    isEstimate: true
  };
};
