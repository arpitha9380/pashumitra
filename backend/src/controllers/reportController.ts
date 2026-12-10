import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { parsePositiveInt } from '../utils/params.js';
import { checkFarmAccess, getAnimalWhereForUser, getFarmWhereForUser } from '../utils/accessControl.js';

export const getReportsData = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { range, type, startDate, endDate } = req.query;
    const farmId = parsePositiveInt(req.query.farmId);

    if (farmId) {
      const access = await checkFarmAccess(req.user, farmId, 'READ');
      if (!access.allowed) {
        return res.status(access.status).json({ success: false, message: access.message });
      }
    }

    const now = new Date();
    let start: Date;
    let end: Date = new Date();

    if (startDate && endDate) {
      start = new Date(String(startDate));
      end = new Date(String(endDate));
    } else if (range === 'daily') {
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (range === 'weekly') {
      start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (range === 'monthly') {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (range === 'yearly') {
      start = new Date(now.getFullYear(), 0, 1);
    } else {
      start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    }

    const animalFilter = farmId ? { farmId } : getAnimalWhereForUser(req.user);
    const farmRelationFilter = farmId ? { farmId } : { farm: getFarmWhereForUser(req.user) };

    const reportData: any = {};

    if (type === 'milk' || type === 'all' || !type) {
      reportData.milk = await prisma.milkProduction.findMany({
        where: { animal: animalFilter, productionDate: { gte: start, lte: end } },
        include: { animal: { select: { tagNumber: true, name: true, breed: true } } },
        orderBy: { productionDate: 'desc' },
      });
    }

    if (type === 'feed' || type === 'all' || !type) {
      reportData.feed = await prisma.feedRecord.findMany({
        where: { animal: animalFilter, feedDate: { gte: start, lte: end } },
        include: { animal: { select: { tagNumber: true, name: true, breed: true } } },
        orderBy: { feedDate: 'desc' },
      });
    }

    if (type === 'expense' || type === 'all' || !type) {
      reportData.expenses = await prisma.expense.findMany({
        where: { ...farmRelationFilter, expenseDate: { gte: start, lte: end } },
        include: { farm: { select: { name: true, district: true } } },
        orderBy: { expenseDate: 'desc' },
      });
    }

    if (type === 'health' || type === 'all' || !type) {
      reportData.health = await prisma.healthRecord.findMany({
        where: { animal: animalFilter, recordDate: { gte: start, lte: end } },
        include: { animal: { select: { tagNumber: true, name: true, breed: true } } },
        orderBy: { recordDate: 'desc' },
      });
    }

    if (type === 'vaccination' || type === 'all' || !type) {
      reportData.vaccinations = await prisma.vaccination.findMany({
        where: { animal: animalFilter, vaccinationDate: { gte: start, lte: end } },
        include: { animal: { select: { tagNumber: true, name: true, breed: true } } },
        orderBy: { vaccinationDate: 'desc' },
      });
    }

    if (type === 'breeding' || type === 'all' || !type) {
      reportData.breeding = await prisma.breedingRecord.findMany({
        where: { animal: animalFilter, breedingDate: { gte: start, lte: end } },
        include: { animal: { select: { tagNumber: true, name: true, breed: true } } },
        orderBy: { breedingDate: 'desc' },
      });
    }

    if (type === 'sales' || type === 'all' || !type) {
      reportData.sales = await prisma.animalSale.findMany({
        where: { animal: animalFilter, saleDate: { gte: start, lte: end } },
        include: { animal: { select: { tagNumber: true, name: true, breed: true } } },
        orderBy: { saleDate: 'desc' },
      });
    }

    if (type === 'workforce' || type === 'all' || !type) {
      reportData.workforce = await prisma.workforceMember.findMany({
        where: farmRelationFilter,
        include: { farm: { select: { name: true, district: true } } },
        orderBy: { joiningDate: 'desc' },
      });
    }

    if (type === 'monitoring' || type === 'all' || !type) {
      reportData.monitoring = await prisma.farmMonitoringPhoto.findMany({
        where: { ...farmRelationFilter, capturedAt: { gte: start, lte: end } },
        include: {
          farm: { select: { name: true } },
          uploadedBy: { select: { name: true, role: true } },
        },
        orderBy: { capturedAt: 'desc' },
      });
    }

    return res.json({
      success: true,
      timeframe: { start: start.toISOString(), end: end.toISOString() },
      data: reportData,
    });
  } catch (error) {
    next(error);
  }
};
