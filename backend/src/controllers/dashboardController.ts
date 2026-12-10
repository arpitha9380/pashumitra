import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { DEFAULT_MILK_PRICE_PER_LITER } from '../utils/constants.js';
import { parsePositiveInt } from '../utils/params.js';
import { checkFarmAccess, getAnimalWhereForUser, getFarmWhereForUser } from '../utils/accessControl.js';

const resolveScopedFilters = async (req: AuthRequest) => {
  const farmId = parsePositiveInt(req.query.farmId);
  if (farmId) {
    const access = await checkFarmAccess(req.user, farmId, 'READ');
    if (!access.allowed) {
      return { errorStatus: access.status, errorMessage: access.message };
    }
    return {
      farmFilter: { id: farmId },
      animalFilter: { farmId },
      farmIdFilter: { farmId },
    };
  }
  const baseFarmFilter = getFarmWhereForUser(req.user);
  return {
    farmFilter: baseFarmFilter,
    animalFilter: getAnimalWhereForUser(req.user),
    farmIdFilter: { farm: baseFarmFilter },
  };
};

export const getDashboardSummary = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const scoped = await resolveScopedFilters(req);
    if ('errorStatus' in scoped) {
      return res.status(scoped.errorStatus!).json({ success: false, message: scoped.errorMessage });
    }
    const { farmFilter, animalFilter, farmIdFilter } = scoped;

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const thirtyDaysAhead = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    const [
      totalFarms,
      totalAnimals,
      activeAnimals,
      cowsCount,
      buffaloesCount,
      pregnantAnimals,
      milkToday,
      milkThisMonth,
      monthlyFeedCost,
      monthlyExpenses,
      monthlySales,
      vaccinationsDueSoon,
      vaccinationsOverdue,
      healthRiskCount,
      recentHealthIssues,
      activeWorkforceCount,
      monitoringPhotosCount,
      farmsForPrice,
    ] = await Promise.all([
      prisma.farm.count({ where: farmFilter }),
      prisma.animal.count({ where: animalFilter }),
      prisma.animal.count({ where: { ...animalFilter, status: 'ACTIVE' } }),
      prisma.animal.count({ where: { ...animalFilter, species: 'COW' } }),
      prisma.animal.count({ where: { ...animalFilter, species: 'BUFFALO' } }),
      prisma.breedingRecord.count({ where: { animal: animalFilter, pregnancyStatus: 'CONFIRMED' } }),
      prisma.milkProduction.aggregate({
        where: { animal: animalFilter, productionDate: { gte: todayStart } },
        _sum: { totalLiters: true },
      }),
      prisma.milkProduction.aggregate({
        where: { animal: animalFilter, productionDate: { gte: firstDayOfMonth } },
        _sum: { totalLiters: true },
      }),
      prisma.feedRecord.aggregate({
        where: { animal: animalFilter, feedDate: { gte: firstDayOfMonth } },
        _sum: { cost: true },
      }),
      prisma.expense.aggregate({
        where: { ...farmIdFilter, expenseDate: { gte: firstDayOfMonth } },
        _sum: { amount: true },
      }),
      prisma.animalSale.aggregate({
        where: { animal: animalFilter, saleDate: { gte: firstDayOfMonth } },
        _sum: { salePrice: true },
      }),
      prisma.vaccination.count({
        where: { animal: animalFilter, nextDueDate: { gte: now, lte: thirtyDaysAhead } },
      }),
      prisma.vaccination.count({
        where: { animal: animalFilter, nextDueDate: { lt: now } },
      }),
      prisma.healthRecord.count({
        where: { animal: animalFilter, recordDate: { gte: fourteenDaysAgo } },
      }),
      prisma.healthRecord.findMany({
        where: { animal: animalFilter },
        include: { animal: { select: { id: true, tagNumber: true, name: true } } },
        orderBy: { recordDate: 'desc' },
        take: 5,
      }),
      prisma.workforceMember.count({
        where: { ...farmIdFilter, status: 'ACTIVE' },
      }),
      prisma.farmMonitoringPhoto.count({
        where: farmIdFilter,
      }),
      prisma.farm.findMany({
        where: farmFilter,
        select: { milkPricePerLiter: true },
      }),
    ]);

    const avgMilkPrice =
      farmsForPrice.length > 0
        ? farmsForPrice.reduce((sum, f) => sum + (f.milkPricePerLiter || DEFAULT_MILK_PRICE_PER_LITER), 0) /
          farmsForPrice.length
        : DEFAULT_MILK_PRICE_PER_LITER;

    const milkTodayLiters = milkToday._sum.totalLiters || 0;
    const milkThisMonthLiters = milkThisMonth._sum.totalLiters || 0;
    const totalExpensesMonth = (monthlyExpenses._sum.amount || 0) + (monthlyFeedCost._sum.cost || 0);
    const estimatedMilkRevenue = milkThisMonthLiters * avgMilkPrice;
    const salesRevenueMonth = monthlySales._sum.salePrice || 0;
    const totalRevenueMonth = estimatedMilkRevenue + salesRevenueMonth;
    const estimatedProfitMonth = totalRevenueMonth - totalExpensesMonth;
    const averageMilkPerAnimal = activeAnimals > 0 ? parseFloat((milkTodayLiters / activeAnimals).toFixed(2)) : 0;

    return res.json({
      success: true,
      data: {
        totalFarms,
        totalAnimals,
        activeAnimals,
        cowsCount,
        buffaloesCount,
        pregnantAnimals,
        milkTodayLiters: parseFloat(milkTodayLiters.toFixed(2)),
        milkThisMonthLiters: parseFloat(milkThisMonthLiters.toFixed(2)),
        averageMilkPerAnimal,
        monthlyFeedCost: parseFloat((monthlyFeedCost._sum.cost || 0).toFixed(2)),
        monthlyExpenses: parseFloat(totalExpensesMonth.toFixed(2)),
        monthlyRevenue: parseFloat(totalRevenueMonth.toFixed(2)),
        estimatedProfitMonth: parseFloat(estimatedProfitMonth.toFixed(2)),
        vaccinationsDueSoon,
        vaccinationsOverdue,
        healthRiskCount,
        recentHealthIssues,
        activeWorkforceCount,
        monitoringPhotosCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getFarmComparison = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const farms = await prisma.farm.findMany({
      where: getFarmWhereForUser(req.user),
      select: {
        id: true,
        name: true,
        district: true,
        state: true,
        milkPricePerLiter: true,
      },
      orderBy: { id: 'asc' },
    });

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const now = new Date();

    const comparisons = await Promise.all(
      farms.map(async (farm) => {
        const [
          activeAnimals,
          milk30,
          feed30,
          exp30,
          sales30,
          activeStaff,
          overdueVaccines,
          recentHealth,
          totalPhotos,
        ] = await Promise.all([
          prisma.animal.count({ where: { farmId: farm.id, status: 'ACTIVE' } }),
          prisma.milkProduction.aggregate({
            where: { animal: { farmId: farm.id }, productionDate: { gte: thirtyDaysAgo } },
            _sum: { totalLiters: true },
          }),
          prisma.feedRecord.aggregate({
            where: { animal: { farmId: farm.id }, feedDate: { gte: thirtyDaysAgo } },
            _sum: { cost: true, quantityKg: true },
          }),
          prisma.expense.aggregate({
            where: { farmId: farm.id, expenseDate: { gte: thirtyDaysAgo } },
            _sum: { amount: true },
          }),
          prisma.animalSale.aggregate({
            where: { animal: { farmId: farm.id }, saleDate: { gte: thirtyDaysAgo } },
            _sum: { salePrice: true },
          }),
          prisma.workforceMember.count({ where: { farmId: farm.id, status: 'ACTIVE' } }),
          prisma.vaccination.count({ where: { animal: { farmId: farm.id, status: 'ACTIVE' }, nextDueDate: { lt: now } } }),
          prisma.healthRecord.count({ where: { animal: { farmId: farm.id, status: 'ACTIVE' }, recordDate: { gte: sevenDaysAgo } } }),
          prisma.farmMonitoringPhoto.count({ where: { farmId: farm.id } }),
        ]);

        const milkLiters = milk30._sum.totalLiters || 0;
        const feedCost = feed30._sum.cost || 0;
        const otherExpenses = exp30._sum.amount || 0;
        const totalExpenses = feedCost + otherExpenses;
        const milkPrice = farm.milkPricePerLiter || DEFAULT_MILK_PRICE_PER_LITER;
        const revenue = milkLiters * milkPrice + (sales30._sum.salePrice || 0);
        const profit = revenue - totalExpenses;

        return {
          farmId: farm.id,
          farmName: farm.name,
          district: farm.district,
          state: farm.state,
          activeAnimals,
          milk30DaysLiters: parseFloat(milkLiters.toFixed(1)),
          avgDailyMilkPerAnimal: activeAnimals > 0 ? parseFloat((milkLiters / 30 / activeAnimals).toFixed(2)) : 0,
          feedCost30Days: parseFloat(feedCost.toFixed(2)),
          totalExpenses30Days: parseFloat(totalExpenses.toFixed(2)),
          revenue30Days: parseFloat(revenue.toFixed(2)),
          estimatedProfit30Days: parseFloat(profit.toFixed(2)),
          activeStaff,
          overdueVaccines,
          recentHealthIssues: recentHealth,
          totalPhotos,
        };
      })
    );

    return res.json({ success: true, data: comparisons });
  } catch (error) {
    next(error);
  }
};

export const getMilkProductionChart = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const scoped = await resolveScopedFilters(req);
    if ('errorStatus' in scoped) {
      return res.status(scoped.errorStatus!).json({ success: false, message: scoped.errorMessage });
    }

    const fortyFiveDaysAgo = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000);
    const milkRecords = await prisma.milkProduction.findMany({
      where: {
        animal: scoped.animalFilter,
        productionDate: { gte: fortyFiveDaysAgo },
      },
      orderBy: { productionDate: 'asc' },
    });

    const grouped: { [date: string]: number } = {};
    milkRecords.forEach((r) => {
      const dateStr = r.productionDate.toISOString().split('T')[0];
      grouped[dateStr] = (grouped[dateStr] || 0) + r.totalLiters;
    });

    const chartData = Object.keys(grouped)
      .slice(-30)
      .map((date) => ({
        date,
        totalLiters: parseFloat(grouped[date].toFixed(2)),
      }));

    return res.json({ success: true, data: chartData });
  } catch (error) {
    next(error);
  }
};

export const getExpensesChart = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const scoped = await resolveScopedFilters(req);
    if ('errorStatus' in scoped) {
      return res.status(scoped.errorStatus!).json({ success: false, message: scoped.errorMessage });
    }

    const expenses = await prisma.expense.groupBy({
      by: ['category'],
      where: scoped.farmIdFilter,
      _sum: { amount: true },
    });

    const chartData = expenses.map((e) => ({
      category: e.category,
      amount: parseFloat((e._sum.amount || 0).toFixed(2)),
    }));

    return res.json({ success: true, data: chartData });
  } catch (error) {
    next(error);
  }
};

export const getFeedConsumptionChart = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const scoped = await resolveScopedFilters(req);
    if ('errorStatus' in scoped) {
      return res.status(scoped.errorStatus!).json({ success: false, message: scoped.errorMessage });
    }

    const feedRecords = await prisma.feedRecord.groupBy({
      by: ['feedType'],
      where: { animal: scoped.animalFilter },
      _sum: { quantityKg: true, cost: true },
    });

    const chartData = feedRecords.map((f) => ({
      feedType: f.feedType,
      quantityKg: parseFloat((f._sum.quantityKg || 0).toFixed(2)),
      cost: parseFloat((f._sum.cost || 0).toFixed(2)),
    }));

    return res.json({ success: true, data: chartData });
  } catch (error) {
    next(error);
  }
};

export const getTopAnimalsChart = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const scoped = await resolveScopedFilters(req);
    if ('errorStatus' in scoped) {
      return res.status(scoped.errorStatus!).json({ success: false, message: scoped.errorMessage });
    }

    const topMilk = await prisma.milkProduction.groupBy({
      by: ['animalId'],
      where: { animal: scoped.animalFilter },
      _sum: { totalLiters: true },
      orderBy: { _sum: { totalLiters: 'desc' } },
      take: 10,
    });

    const animalIds = topMilk.map((m) => m.animalId);
    const animals = await prisma.animal.findMany({
      where: { id: { in: animalIds } },
      select: { id: true, tagNumber: true, name: true, breed: true },
    });

    const animalMap = new Map(animals.map((a) => [a.id, a]));

    const chartData = topMilk.map((m) => {
      const a = animalMap.get(m.animalId);
      return {
        tagNumber: a?.tagNumber || `ID-${m.animalId}`,
        name: a?.name || 'Unknown',
        breed: a?.breed || '',
        totalLiters: parseFloat((m._sum.totalLiters || 0).toFixed(2)),
      };
    });

    return res.json({ success: true, data: chartData });
  } catch (error) {
    next(error);
  }
};

export const getAnimalBreedsChart = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const scoped = await resolveScopedFilters(req);
    if ('errorStatus' in scoped) {
      return res.status(scoped.errorStatus!).json({ success: false, message: scoped.errorMessage });
    }

    const breeds = await prisma.animal.groupBy({
      by: ['breed'],
      where: scoped.animalFilter,
      _count: { id: true },
    });

    const chartData = breeds.map((b) => ({
      breed: b.breed,
      count: b._count.id,
    }));

    return res.json({ success: true, data: chartData });
  } catch (error) {
    next(error);
  }
};
