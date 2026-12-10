import { prisma } from '../../utils/prisma.js';
import { DEFAULT_MILK_PRICE_PER_LITER } from '../../utils/constants.js';

export interface ProfitForecastResult {
  farmId: number;
  currentRevenue: number;
  currentExpenses: number;
  currentProfit: number;
  projected7DayProfit: number;
  projected30DayProfit: number;
  expectedChangePercent: number;
  mainReasons: string[];
}

export const forecastFarmProfit = async (farmId: number): Promise<ProfitForecastResult | null> => {
  const farm = await prisma.farm.findUnique({
    where: { id: farmId },
    include: {
      animals: {
        include: {
          milkRecords: { orderBy: { productionDate: 'desc' }, take: 30 },
          sales: { orderBy: { saleDate: 'desc' }, take: 10 }
        }
      },
      expenses: { orderBy: { expenseDate: 'desc' }, take: 100 }
    }
  });

  if (!farm) {
    return null;
  }

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

  // Current 30 days
  let currentMilkLiters = 0;
  let prevMilkLiters = 0;
  let animalSalesRevenue = 0;

  for (const animal of farm.animals) {
    for (const record of animal.milkRecords) {
      if (new Date(record.productionDate) >= thirtyDaysAgo) {
        currentMilkLiters += record.totalLiters;
      } else if (new Date(record.productionDate) >= sixtyDaysAgo) {
        prevMilkLiters += record.totalLiters;
      }
    }
    for (const sale of animal.sales) {
       if (new Date(sale.saleDate) >= thirtyDaysAgo) {
         animalSalesRevenue += sale.salePrice;
       }
    }
  }

  const milkPrice = farm.milkPricePerLiter || DEFAULT_MILK_PRICE_PER_LITER;
  const currentRevenue = (currentMilkLiters * milkPrice) + animalSalesRevenue;
  const prevRevenue = (prevMilkLiters * milkPrice);

  let currentExpenses = 0;
  let prevExpenses = 0;
  let feedCost = 0;
  let prevFeedCost = 0;

  for (const exp of farm.expenses) {
    const expenseDate = new Date(exp.expenseDate);
    if (expenseDate >= thirtyDaysAgo) {
      currentExpenses += exp.amount;
      if (exp.category === 'FEED') feedCost += exp.amount;
    } else if (expenseDate >= sixtyDaysAgo) {
      prevExpenses += exp.amount;
      if (exp.category === 'FEED') prevFeedCost += exp.amount;
    }
  }

  const currentProfit = currentRevenue - currentExpenses;
  const prevProfit = prevRevenue - prevExpenses;

  // Projection logic
  const dailyProfitAvg = currentProfit / 30;
  const projected7DayProfit = parseFloat((dailyProfitAvg * 7).toFixed(2));
  
  // Apply a trend multiplier based on the last 60 days if data exists
  let trendMultiplier = 1.0;
  if (prevProfit > 0) {
     trendMultiplier = currentProfit / prevProfit;
     trendMultiplier = Math.max(0.8, Math.min(1.2, trendMultiplier));
  }

  const projected30DayProfit = parseFloat(((currentProfit * trendMultiplier)).toFixed(2));
  
  let expectedChangePercent = 0;
  if (currentProfit !== 0) {
     expectedChangePercent = parseFloat((((projected30DayProfit - currentProfit) / Math.abs(currentProfit)) * 100).toFixed(1));
  }

  const mainReasons: string[] = [];
  if (currentMilkLiters > prevMilkLiters && prevMilkLiters > 0) {
     mainReasons.push('Increased milk production');
  } else if (currentMilkLiters < prevMilkLiters) {
     mainReasons.push('Decreased milk production');
  }
  
  if (feedCost > prevFeedCost && prevFeedCost > 0) {
     mainReasons.push('Higher feed expenses');
  } else if (feedCost <= prevFeedCost && feedCost > 0) {
     mainReasons.push('Stable or reduced feed costs');
  }

  if (mainReasons.length === 0) {
     mainReasons.push('Stable operational performance');
  }

  return {
    farmId: farm.id,
    currentRevenue: parseFloat(currentRevenue.toFixed(2)),
    currentExpenses: parseFloat(currentExpenses.toFixed(2)),
    currentProfit: parseFloat(currentProfit.toFixed(2)),
    projected7DayProfit,
    projected30DayProfit,
    expectedChangePercent,
    mainReasons
  };
};
