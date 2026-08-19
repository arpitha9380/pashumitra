import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { AuthRequest } from '../middleware/authMiddleware.js';

export const getDashboardSummary = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const farmFilter = isFarmer ? { userId } : {};
    const animalFilter = isFarmer ? { farm: { userId } } : {};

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
        where: { farm: farmFilter, expenseDate: { gte: firstDayOfMonth } },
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
    ]);

    const milkTodayLiters = milkToday._sum.totalLiters || 0;
    const milkThisMonthLiters = milkThisMonth._sum.totalLiters || 0;
    const totalExpensesMonth = (monthlyExpenses._sum.amount || 0) + (monthlyFeedCost._sum.cost || 0);
    const estimatedMilkRevenue = milkThisMonthLiters * 55; // ₹55 / Liter average price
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
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMilkProductionChart = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const milkRecords = await prisma.milkProduction.findMany({
      where: isFarmer ? { animal: { farm: { userId } } } : {},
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
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const expenses = await prisma.expense.groupBy({
      by: ['category'],
      where: isFarmer ? { farm: { userId } } : {},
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
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const feedRecords = await prisma.feedRecord.groupBy({
      by: ['feedType'],
      where: isFarmer ? { animal: { farm: { userId } } } : {},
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
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const topMilk = await prisma.milkProduction.groupBy({
      by: ['animalId'],
      where: isFarmer ? { animal: { farm: { userId } } } : {},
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
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const breeds = await prisma.animal.groupBy({
      by: ['breed'],
      where: isFarmer ? { farm: { userId } } : {},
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
