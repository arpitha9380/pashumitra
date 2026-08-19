import { prisma } from '../../utils/prisma.js';

export const generateRecommendations = async (farmId: number) => {
  const farm = await prisma.farm.findUnique({
    where: { id: farmId },
    include: {
      animals: {
        include: {
          milkRecords: { orderBy: { productionDate: 'desc' }, take: 7 },
          feedRecords: { orderBy: { feedDate: 'desc' }, take: 7 },
          vaccinations: { where: { nextDueDate: { lt: new Date() } } },
          healthRecords: { orderBy: { recordDate: 'desc' }, take: 1 }
        }
      },
      expenses: { orderBy: { expenseDate: 'desc' }, take: 30 }
    }
  });

  if (!farm) return [];

  const newRecommendations = [];
  let highRiskAnimals = 0;
  let overdueVaccines = 0;
  let lowMilkAnimals = 0;

  for (const animal of farm.animals) {
    if (animal.status !== 'ACTIVE') continue;

    if (animal.vaccinations.length > 0) {
      overdueVaccines += animal.vaccinations.length;
    }

    if (animal.healthRecords.length > 0) {
       const rec = animal.healthRecords[0];
       const daysAgo = (new Date().getTime() - new Date(rec.recordDate).getTime()) / (1000 * 3600 * 24);
       if (daysAgo <= 7) highRiskAnimals++;
    }

    if (animal.milkRecords.length >= 3 && animal.gender === 'FEMALE') {
       const recentAvg = animal.milkRecords.slice(0,3).reduce((a,c)=>a+c.totalLiters,0)/3;
       if (recentAvg < 8) lowMilkAnimals++; // Example static threshold for medium alert
    }
  }

  // 1. Health Alert (HIGH / CRITICAL)
  if (highRiskAnimals > 0) {
    newRecommendations.push({
      farmId,
      title: 'Health Risk Detected',
      priority: highRiskAnimals >= 3 ? 'CRITICAL' : 'HIGH',
      reason: `${highRiskAnimals} animal(s) show recent health issues.`,
      supportingData: JSON.stringify({ count: highRiskAnimals }),
      recommendedAction: 'Veterinary inspection recommended for affected animals.',
      status: 'NEW'
    });
  }

  // 2. Vaccination Alert (HIGH)
  if (overdueVaccines > 0) {
    newRecommendations.push({
      farmId,
      title: 'Vaccinations Overdue',
      priority: overdueVaccines >= 5 ? 'HIGH' : 'MEDIUM',
      reason: `${overdueVaccines} vaccination(s) are currently overdue.`,
      supportingData: JSON.stringify({ count: overdueVaccines }),
      recommendedAction: 'Schedule vaccinations immediately to prevent disease outbreaks.',
      status: 'NEW'
    });
  }

  // 3. Production Alert (MEDIUM)
  if (lowMilkAnimals > 0) {
    newRecommendations.push({
      farmId,
      title: 'Low Milk Production',
      priority: 'MEDIUM',
      reason: `${lowMilkAnimals} animal(s) are producing significantly below expected averages.`,
      supportingData: JSON.stringify({ count: lowMilkAnimals }),
      recommendedAction: 'Review feed quality and check for subclinical health issues.',
      status: 'NEW'
    });
  }

  // Generate and save to DB
  const saved = [];
  for (const rec of newRecommendations) {
    // Check if a similar NEW recommendation already exists to avoid duplicates
    const existing = await prisma.aIRecommendation.findFirst({
      where: { farmId, title: rec.title, status: 'NEW' }
    });
    
    if (!existing) {
      const created = await prisma.aIRecommendation.create({ data: rec });
      saved.push(created);
    }
  }

  // Return all NEW and ACKNOWLEDGED recommendations for the farm
  const allActive = await prisma.aIRecommendation.findMany({
    where: { farmId, status: { in: ['NEW', 'ACKNOWLEDGED'] } },
    orderBy: { priority: 'asc' } // In a real scenario we map priorities to int for sorting, or sort in memory
  });

  return allActive;
};
