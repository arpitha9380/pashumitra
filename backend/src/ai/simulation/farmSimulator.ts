import { prisma } from '../../utils/prisma.js';
import { DEFAULT_MILK_PRICE_PER_LITER } from '../../utils/constants.js';

export interface SimulationParams {
  farmId: number;
  milkProductionChangePercent: number;
  milkPriceChangePerLiter: number;
  feedCostChangePercent: number;
  feedConsumptionChangePercent: number;
  sellAnimalsCount: number;
  addAnimalsCount: number;
}

export interface SimulationResult {
  currentRevenue: number;
  currentExpenses: number;
  currentProfit: number;
  simulatedRevenue: number;
  simulatedExpenses: number;
  simulatedProfit: number;
  profitDifference: number;
  profitChangePercent: number;
}

export const simulateFarmScenario = async (params: SimulationParams): Promise<SimulationResult | null> => {
  const farm = await prisma.farm.findUnique({
    where: { id: params.farmId },
    include: {
      animals: {
        include: {
          milkRecords: { orderBy: { productionDate: 'desc' }, take: 30 },
          feedRecords: { orderBy: { feedDate: 'desc' }, take: 30 },
        }
      },
      expenses: { orderBy: { expenseDate: 'desc' }, take: 30 }
    }
  });

  if (!farm) return null;

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  let currentMilkLiters = 0;
  let currentFeedExpenses = 0;
  let otherExpenses = 0;

  for (const animal of farm.animals) {
    if (animal.status === 'ACTIVE') {
      const recentMilk = animal.milkRecords.filter(m => new Date(m.productionDate) >= thirtyDaysAgo);
      currentMilkLiters += recentMilk.reduce((acc, c) => acc + c.totalLiters, 0);
    }
  }

  for (const exp of farm.expenses) {
    if (new Date(exp.expenseDate) >= thirtyDaysAgo) {
      if (exp.category === 'FEED') {
        currentFeedExpenses += exp.amount;
      } else {
        otherExpenses += exp.amount;
      }
    }
  }

  const baseMilkPrice = farm.milkPricePerLiter || DEFAULT_MILK_PRICE_PER_LITER;
  const currentRevenue = currentMilkLiters * baseMilkPrice;
  const currentExpenses = currentFeedExpenses + otherExpenses;
  const currentProfit = currentRevenue - currentExpenses;

  // Apply Simulation
  // 1. Animals Adjustment (Simplified assumption: average production/feed cost per animal applies to new/removed)
  const activeAnimalsCount = farm.animals.filter(a => a.status === 'ACTIVE').length;
  let simulatedActiveAnimalsCount = activeAnimalsCount - params.sellAnimalsCount + params.addAnimalsCount;
  if (simulatedActiveAnimalsCount < 0) simulatedActiveAnimalsCount = 0;

  const ratio = activeAnimalsCount > 0 ? simulatedActiveAnimalsCount / activeAnimalsCount : 1;

  // 2. Adjust volumes based on ratio and percentage changes
  let simulatedMilkLiters = currentMilkLiters * ratio;
  simulatedMilkLiters = simulatedMilkLiters * (1 + params.milkProductionChangePercent / 100);

  let simulatedFeedExpenses = currentFeedExpenses * ratio;
  // Apply consumption change first, then cost change
  simulatedFeedExpenses = simulatedFeedExpenses * (1 + params.feedConsumptionChangePercent / 100);
  simulatedFeedExpenses = simulatedFeedExpenses * (1 + params.feedCostChangePercent / 100);

  // 3. Calculate simulated financial results
  const simulatedMilkPrice = baseMilkPrice + params.milkPriceChangePerLiter;
  const simulatedRevenue = simulatedMilkLiters * simulatedMilkPrice;
  const simulatedExpenses = simulatedFeedExpenses + otherExpenses; // Assuming other expenses stay constant
  const simulatedProfit = simulatedRevenue - simulatedExpenses;

  const profitDifference = simulatedProfit - currentProfit;
  const profitChangePercent = currentProfit !== 0 ? (profitDifference / Math.abs(currentProfit)) * 100 : 0;

  return {
    currentRevenue: parseFloat(currentRevenue.toFixed(2)),
    currentExpenses: parseFloat(currentExpenses.toFixed(2)),
    currentProfit: parseFloat(currentProfit.toFixed(2)),
    simulatedRevenue: parseFloat(simulatedRevenue.toFixed(2)),
    simulatedExpenses: parseFloat(simulatedExpenses.toFixed(2)),
    simulatedProfit: parseFloat(simulatedProfit.toFixed(2)),
    profitDifference: parseFloat(profitDifference.toFixed(2)),
    profitChangePercent: parseFloat(profitChangePercent.toFixed(1))
  };
};
