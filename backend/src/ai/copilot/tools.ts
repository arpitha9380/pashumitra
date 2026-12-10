import { prisma } from '../../utils/prisma.js';
import { detectAnomalies } from '../health/anomalyDetection.js';
import { estimateAnimalHealthRisk } from '../health/healthRisk.js';
import { predictAnimalMilkYield } from '../forecasting/milkForecast.js';
import { generateRecommendations } from '../recommendations/recommendationEngine.js';

export const getFarmSummary = async (farmId: number) => {
  const farm = await prisma.farm.findUnique({ where: { id: farmId }, include: { animals: true } });
  return `Farm ${farm?.name} has ${farm?.animals.filter(a => a.status === 'ACTIVE').length} active animals.`;
};

export const getMilkProductionSummary = async (farmId: number) => {
  const animals = await prisma.animal.findMany({
    where: { farmId, status: 'ACTIVE', gender: 'FEMALE' },
    include: { milkRecords: { orderBy: { productionDate: 'desc' }, take: 1 } }
  });

  let totalMilk = 0;
  animals.forEach(a => {
    if (a.milkRecords.length > 0) totalMilk += a.milkRecords[0].totalLiters;
  });

  return `The total recent daily milk production across all active animals is approximately ${Math.round(totalMilk)} liters.`;
};

export const getLowMilkProduction = async (farmId: number) => {
  const animals = await prisma.animal.findMany({
    where: { farmId, status: 'ACTIVE', gender: 'FEMALE' },
    include: { milkRecords: { orderBy: { productionDate: 'desc' }, take: 7 } }
  });
  
  const low = animals.filter(a => {
    if (a.milkRecords.length === 0) return false;
    const avg = a.milkRecords.reduce((acc, c) => acc + c.totalLiters, 0) / a.milkRecords.length;
    return avg < 10;
  });

  if (low.length === 0) return "No animals currently have significantly low milk production.";
  return `Animals with low production: ${low.map(a => a.tagNumber).join(', ')}`;
};

export const getVaccinationsDue = async (farmId: number) => {
  const animals = await prisma.animal.findMany({
    where: { farmId, status: 'ACTIVE' },
    include: { vaccinations: { where: { nextDueDate: { lt: new Date() } } } }
  });

  const due = animals.filter(a => a.vaccinations.length > 0);
  if (due.length === 0) return "No vaccinations are currently overdue.";
  
  return `Animals with overdue vaccinations: ${due.map(a => `${a.tagNumber} (${a.vaccinations.length})`).join(', ')}`;
};

export const getFinancialSummary = async (farmId: number) => {
  // Simplified for tool response
  const expenses = await prisma.expense.findMany({ where: { farmId }, orderBy: { expenseDate: 'desc' }, take: 30 });
  const totalExp = expenses.reduce((a,c) => a + c.amount, 0);
  return `Total expenses in the last 30 days roughly amount to ₹${totalExp}. Detailed profit forecasting is available on the dashboard.`;
};

export const explainMilkDecline = async (farmId: number) => {
  const anomalies = await detectAnomalies(farmId);
  const milkAnomalies = anomalies.filter(a => a.type === 'MILK');
  
  if (milkAnomalies.length === 0) {
    return "Recent data shows overall milk production is stable with no anomalous drops detected across active cattle.";
  }

  const explanations = milkAnomalies.map(a => 
    `Animal ${a.tagNumber} experienced a ${Math.abs(a.deviationPercent)}% drop in milk production (Expected: ${a.expectedValue}L, Actual: ${a.actualValue}L). Contributing factors: ${a.contributingFactors.join(', ')}.`
  );

  return `Here is the analysis on production decline: \n` + explanations.join('\n');
};

export const getBreedingSchedule = async (farmId: number) => {
  const animals = await prisma.animal.findMany({
    where: { farmId, status: 'ACTIVE' },
    include: {
      breeding: {
        where: { pregnancyStatus: { in: ['CONFIRMED', 'PREGNANT'] } },
        orderBy: { expectedDeliveryDate: 'asc' }
      }
    }
  });

  const pregnant = animals.filter(a => a.breeding.length > 0);
  if (pregnant.length === 0) return "There are currently no confirmed pregnant animals.";

  const details = pregnant.map(a => {
    const record = a.breeding[0];
    const dateStr = record.expectedDeliveryDate ? new Date(record.expectedDeliveryDate).toLocaleDateString() : 'N/A';
    return `${a.tagNumber} (${a.breed}) - Expected Delivery: ${dateStr}`;
  });

  return `Currently, there are ${pregnant.length} pregnant animals:\n` + details.join('\n');
};

export const getFeedConsumption = async (farmId: number) => {
  const animals = await prisma.animal.findMany({
    where: { farmId, status: 'ACTIVE' },
    include: { feedRecords: { orderBy: { feedDate: 'desc' }, take: 1 } }
  });

  let totalKg = 0;
  let count = 0;
  animals.forEach(a => {
    if (a.feedRecords.length > 0) {
      totalKg += a.feedRecords[0].quantityKg;
      count++;
    }
  });

  if (count === 0) return "No feed consumption logs recorded recently.";
  return `The total daily feed consumption across ${count} active animals is approximately ${Math.round(totalKg)} kg.`;
};

export const getHealthRisks = async (farmId: number) => {
  const animals = await prisma.animal.findMany({
    where: { farmId, status: 'ACTIVE' },
    select: { id: true },
    take: 30,
  });

  const risks = await Promise.all(animals.map((a) => estimateAnimalHealthRisk(a.id)));
  const elevated = risks
    .filter((r): r is NonNullable<typeof r> => r !== null && r.riskLevel !== 'LOW')
    .sort((a, b) => b.score - a.score);

  if (elevated.length === 0) {
    return "All active animals on this farm currently show LOW health risk.";
  }

  return `Animals with elevated health risk:\n` + elevated
    .slice(0, 5)
    .map((r) => `${r.tagNumber} (${r.name}): ${r.riskLevel} risk (score ${r.score}/100) — ${r.contributingFactors.join(', ')}`)
    .join('\n');
};

export const getMilkForecast = async (farmId: number) => {
  const animals = await prisma.animal.findMany({
    where: { farmId, status: 'ACTIVE', gender: 'FEMALE' },
    select: { id: true },
    take: 25,
  });

  const forecasts = (await Promise.all(animals.map((a) => predictAnimalMilkYield(a.id))))
    .filter((f): f is NonNullable<typeof f> => f !== null);

  if (forecasts.length === 0) {
    return "Insufficient milk production history (minimum 5 records per female animal) to generate a forecast.";
  }

  const total7DayDaily = forecasts.reduce((sum, f) => sum + f.forecast7Days, 0);
  const total30DayDaily = forecasts.reduce((sum, f) => sum + f.forecast30Days, 0);
  return `Milk forecast across ${forecasts.length} milking animals: ~${total7DayDaily.toFixed(1)} L/day over the next 7 days and ~${total30DayDaily.toFixed(1)} L/day over the next 30 days.`;
};

export const getRecommendationsSummary = async (farmId: number) => {
  const recs = await generateRecommendations(farmId);
  if (recs.length === 0) {
    return "There are no active AI recommendations or alerts for this farm right now.";
  }
  return `Active AI recommendations (${recs.length}):\n` + recs
    .slice(0, 5)
    .map((r) => `[${r.priority}] ${r.title}: ${r.recommendedAction}`)
    .join('\n');
};
