import { prisma } from '../../utils/prisma.js';
import { generateRecommendations } from '../recommendations/recommendationEngine.js';
import { forecastFarmProfit } from '../forecasting/profitForecast.js';

export const generateFarmReportSummary = async (farmId: number) => {
  const farm = await prisma.farm.findUnique({
    where: { id: farmId },
    include: {
      animals: {
        include: {
          milkRecords: { orderBy: { productionDate: 'desc' }, take: 30 },
          feedRecords: { orderBy: { feedDate: 'desc' }, take: 30 },
          healthRecords: { orderBy: { recordDate: 'desc' }, take: 5 },
          vaccinations: { where: { nextDueDate: { lt: new Date() } } }
        }
      },
      expenses: { orderBy: { expenseDate: 'desc' }, take: 30 },
    }
  });

  if (!farm) return null;

  const totalAnimals = farm.animals.length;
  const activeAnimals = farm.animals.filter(a => a.status === 'ACTIVE').length;
  const soldAnimals = farm.animals.filter(a => a.status === 'SOLD').length;

  let overdueVaccines = 0;
  let recentHealthIssues = 0;
  let expectedDailyMilk = 0;

  for (const animal of farm.animals) {
    if (animal.status !== 'ACTIVE') continue;
    overdueVaccines += animal.vaccinations.length;
    if (animal.healthRecords.length > 0) {
      const daysAgo = (new Date().getTime() - new Date(animal.healthRecords[0].recordDate).getTime()) / (1000 * 3600 * 24);
      if (daysAgo <= 7) recentHealthIssues++;
    }
    if (animal.gender === 'FEMALE') {
       expectedDailyMilk += animal.species === 'COW' ? 14 : 11;
    }
  }

  const recommendations = await generateRecommendations(farmId);
  const profitForecast = await forecastFarmProfit(farmId);

  const reportDate = new Date().toLocaleDateString();

  const executiveSummary = `Executive AI Farm Report - ${farm.name}
Generated: ${reportDate}

HERD STATUS:
Total Animals: ${totalAnimals} (${activeAnimals} Active, ${soldAnimals} Sold)
Herd health is ${recentHealthIssues > 2 ? 'currently experiencing issues' : 'generally stable'}. There are ${recentHealthIssues} recent health cases and ${overdueVaccines} overdue vaccinations.

PRODUCTION & FEED:
Estimated Daily Milk Production: ${Math.round(expectedDailyMilk)} Liters.
${profitForecast ? `FINANCIALS:
Current 30-Day Revenue: ₹${profitForecast.currentRevenue.toLocaleString()}
Current 30-Day Expenses: ₹${profitForecast.currentExpenses.toLocaleString()}
Estimated 30-Day Profit: ₹${profitForecast.currentProfit.toLocaleString()}
Projected 30-Day Profit (Next 30 Days): ₹${profitForecast.projected30DayProfit.toLocaleString()} (${profitForecast.expectedChangePercent > 0 ? '+' : ''}${profitForecast.expectedChangePercent}%)` : ''}

AI RECOMMENDATIONS:
${recommendations.length > 0 ? recommendations.map(r => `- [${r.priority}] ${r.title}: ${r.recommendedAction}`).join('\n') : 'No active alerts.'}

CONCLUSION:
The farm requires ${overdueVaccines > 0 || recentHealthIssues > 0 ? 'immediate attention regarding health/vaccination' : 'continued monitoring of standard operations'}. Profitability is ${profitForecast && profitForecast.expectedChangePercent >= 0 ? 'trending positively' : 'trending negatively'}.
`;

  return {
    executiveSummary,
    metrics: {
      totalAnimals,
      activeAnimals,
      recentHealthIssues,
      overdueVaccines,
      expectedDailyMilk
    },
    recommendations,
    profitForecast
  };
};
