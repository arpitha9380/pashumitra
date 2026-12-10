import { prisma } from '../../utils/prisma.js';
import { AuthUserContext, getFarmWhereForUser } from '../../utils/accessControl.js';
import { DEFAULT_MILK_PRICE_PER_LITER } from '../../utils/constants.js';

export interface FarmDiagnosticContext {
  farmId: number;
  farmName: string;
  district: string;
  milkPricePerLiter: number;
  activeAnimals: number;
  femaleAnimals: number;
  milkLast10DaysLiters: number;
  milkPrev10DaysLiters: number;
  milkChangePercent: number | null;
  milkRecordCountLast10: number;
  feedCostLast10Days: number;
  feedCostPrev10Days: number;
  feedCostChangePercent: number | null;
  feedKgLast10Days: number;
  feedKgPrev10Days: number;
  expensesLast30Days: number;
  expensesPrev30Days: number;
  feedCategoryExpensesLast30: number;
  decliningAnimals: Array<{
    tagNumber: string;
    name: string;
    recentAvg: number;
    prevAvg: number;
    dropPercent: number;
  }>;
  recentHealthIssues: Array<{
    tagNumber: string;
    name: string;
    condition: string;
    recordDate: string;
    treatment: string;
  }>;
  overdueVaccinations: Array<{
    tagNumber: string;
    vaccineName: string;
    nextDueDate: string;
  }>;
  confirmedPregnancies: number;
  activeWorkforce: number;
  inactiveOrLeaveWorkforce: number;
  recentMonitoringPhotos: number;
}

export const retrieveFarmDiagnosticContext = async (farmId: number): Promise<FarmDiagnosticContext | null> => {
  const farm = await prisma.farm.findUnique({
    where: { id: farmId },
    include: {
      animals: {
        where: { status: 'ACTIVE' },
        include: {
          milkRecords: { orderBy: { productionDate: 'desc' }, take: 30 },
          feedRecords: { orderBy: { feedDate: 'desc' }, take: 30 },
          healthRecords: { orderBy: { recordDate: 'desc' }, take: 5 },
          vaccinations: { orderBy: { nextDueDate: 'asc' } },
          breeding: { where: { pregnancyStatus: 'CONFIRMED' } },
        },
      },
      expenses: { orderBy: { expenseDate: 'desc' }, take: 120 },
      workforce: true,
      monitoringPhotos: { orderBy: { capturedAt: 'desc' }, take: 20 },
    },
  });

  if (!farm) return null;

  const now = new Date();
  const tenDaysAgo = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000);
  const twentyDaysAgo = new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000);
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

  let milkLast10DaysLiters = 0;
  let milkPrev10DaysLiters = 0;
  let milkRecordCountLast10 = 0;
  let feedCostLast10Days = 0;
  let feedCostPrev10Days = 0;
  let feedKgLast10Days = 0;
  let feedKgPrev10Days = 0;
  let confirmedPregnancies = 0;

  const decliningAnimals: FarmDiagnosticContext['decliningAnimals'] = [];
  const recentHealthIssues: FarmDiagnosticContext['recentHealthIssues'] = [];
  const overdueVaccinations: FarmDiagnosticContext['overdueVaccinations'] = [];

  for (const animal of farm.animals) {
    confirmedPregnancies += animal.breeding.length;

    let animalRecentSum = 0;
    let animalRecentCnt = 0;
    let animalPrevSum = 0;
    let animalPrevCnt = 0;

    for (const m of animal.milkRecords) {
      const dt = new Date(m.productionDate);
      if (dt >= tenDaysAgo) {
        milkLast10DaysLiters += m.totalLiters;
        milkRecordCountLast10++;
        animalRecentSum += m.totalLiters;
        animalRecentCnt++;
      } else if (dt >= twentyDaysAgo) {
        milkPrev10DaysLiters += m.totalLiters;
        animalPrevSum += m.totalLiters;
        animalPrevCnt++;
      }
    }

    if (animalRecentCnt >= 2 && animalPrevCnt >= 2) {
      const recentAvg = animalRecentSum / animalRecentCnt;
      const prevAvg = animalPrevSum / animalPrevCnt;
      if (prevAvg > 0) {
        const dropPercent = ((recentAvg - prevAvg) / prevAvg) * 100;
        if (dropPercent <= -10) {
          decliningAnimals.push({
            tagNumber: animal.tagNumber,
            name: animal.name,
            recentAvg: parseFloat(recentAvg.toFixed(2)),
            prevAvg: parseFloat(prevAvg.toFixed(2)),
            dropPercent: parseFloat(dropPercent.toFixed(1)),
          });
        }
      }
    }

    for (const f of animal.feedRecords) {
      const dt = new Date(f.feedDate);
      if (dt >= tenDaysAgo) {
        feedCostLast10Days += f.cost;
        feedKgLast10Days += f.quantityKg;
      } else if (dt >= twentyDaysAgo) {
        feedCostPrev10Days += f.cost;
        feedKgPrev10Days += f.quantityKg;
      }
    }

    for (const h of animal.healthRecords) {
      if (new Date(h.recordDate) >= fourteenDaysAgo) {
        recentHealthIssues.push({
          tagNumber: animal.tagNumber,
          name: animal.name,
          condition: h.condition,
          recordDate: new Date(h.recordDate).toISOString().split('T')[0],
          treatment: h.treatment,
        });
      }
    }

    for (const v of animal.vaccinations) {
      if (new Date(v.nextDueDate) < now) {
        overdueVaccinations.push({
          tagNumber: animal.tagNumber,
          vaccineName: v.vaccineName,
          nextDueDate: new Date(v.nextDueDate).toISOString().split('T')[0],
        });
      }
    }
  }

  let expensesLast30Days = 0;
  let expensesPrev30Days = 0;
  let feedCategoryExpensesLast30 = 0;
  for (const exp of farm.expenses) {
    const dt = new Date(exp.expenseDate);
    if (dt >= thirtyDaysAgo) {
      expensesLast30Days += exp.amount;
      if (exp.category === 'FEED') feedCategoryExpensesLast30 += exp.amount;
    } else if (dt >= sixtyDaysAgo) {
      expensesPrev30Days += exp.amount;
    }
  }

  const milkChangePercent =
    milkPrev10DaysLiters > 0
      ? parseFloat((((milkLast10DaysLiters - milkPrev10DaysLiters) / milkPrev10DaysLiters) * 100).toFixed(1))
      : null;

  const feedCostChangePercent =
    feedCostPrev10Days > 0
      ? parseFloat((((feedCostLast10Days - feedCostPrev10Days) / feedCostPrev10Days) * 100).toFixed(1))
      : null;

  decliningAnimals.sort((a, b) => a.dropPercent - b.dropPercent);

  const activeWorkforce = farm.workforce.filter((w) => w.status === 'ACTIVE').length;
  const inactiveOrLeaveWorkforce = farm.workforce.length - activeWorkforce;
  const recentMonitoringPhotos = farm.monitoringPhotos.filter((p) => new Date(p.capturedAt) >= fourteenDaysAgo).length;

  return {
    farmId: farm.id,
    farmName: farm.name,
    district: farm.district,
    milkPricePerLiter: farm.milkPricePerLiter || DEFAULT_MILK_PRICE_PER_LITER,
    activeAnimals: farm.animals.length,
    femaleAnimals: farm.animals.filter((a) => a.gender === 'FEMALE').length,
    milkLast10DaysLiters: parseFloat(milkLast10DaysLiters.toFixed(1)),
    milkPrev10DaysLiters: parseFloat(milkPrev10DaysLiters.toFixed(1)),
    milkChangePercent,
    milkRecordCountLast10,
    feedCostLast10Days: parseFloat(feedCostLast10Days.toFixed(2)),
    feedCostPrev10Days: parseFloat(feedCostPrev10Days.toFixed(2)),
    feedCostChangePercent,
    feedKgLast10Days: parseFloat(feedKgLast10Days.toFixed(1)),
    feedKgPrev10Days: parseFloat(feedKgPrev10Days.toFixed(1)),
    expensesLast30Days: parseFloat(expensesLast30Days.toFixed(2)),
    expensesPrev30Days: parseFloat(expensesPrev30Days.toFixed(2)),
    feedCategoryExpensesLast30: parseFloat(feedCategoryExpensesLast30.toFixed(2)),
    decliningAnimals: decliningAnimals.slice(0, 6),
    recentHealthIssues: recentHealthIssues.slice(0, 6),
    overdueVaccinations: overdueVaccinations.slice(0, 8),
    confirmedPregnancies,
    activeWorkforce,
    inactiveOrLeaveWorkforce,
    recentMonitoringPhotos,
  };
};

export const retrieveMultiFarmContexts = async (user?: AuthUserContext): Promise<FarmDiagnosticContext[]> => {
  const farms = await prisma.farm.findMany({
    where: getFarmWhereForUser(user),
    select: { id: true },
    orderBy: { id: 'asc' },
    take: 10,
  });

  const results = await Promise.all(farms.map((f) => retrieveFarmDiagnosticContext(f.id)));
  return results.filter((r): r is FarmDiagnosticContext => r !== null);
};
