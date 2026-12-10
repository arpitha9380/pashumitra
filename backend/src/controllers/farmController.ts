import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { farmSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { parsePositiveInt } from '../utils/params.js';
import {
  checkFarmAccess,
  getFarmWhereForUser,
  isFarmOwnerOrMultiManager,
} from '../utils/accessControl.js';

export const getFarms = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const farms = await prisma.farm.findMany({
      where: getFarmWhereForUser(req.user),
      include: {
        user: { select: { id: true, name: true, email: true } },
        assignments: {
          include: {
            user: { select: { id: true, name: true, email: true, role: true } },
          },
        },
        _count: {
          select: { animals: true, expenses: true, workforce: true, monitoringPhotos: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, data: farms });
  } catch (error) {
    next(error);
  }
};

export const getFarmById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const farmId = parsePositiveInt(req.params.id);
    if (!farmId) {
      return res.status(400).json({ success: false, message: 'Invalid farm ID' });
    }

    const access = await checkFarmAccess(req.user, farmId, 'READ');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    const farm = await prisma.farm.findUnique({
      where: { id: farmId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        assignments: {
          include: {
            user: { select: { id: true, name: true, email: true, role: true } },
          },
        },
        _count: {
          select: { animals: true, expenses: true, workforce: true, monitoringPhotos: true },
        },
        animals: {
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    return res.json({ success: true, data: farm });
  } catch (error) {
    next(error);
  }
};

export const createFarm = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });

    if (!isFarmOwnerOrMultiManager(req.user?.role)) {
      return res.status(403).json({
        success: false,
        message: 'Only Farm Owners, Multi-Farm Managers, or Super Admins can register new farms',
      });
    }

    const validated = farmSchema.parse(req.body);
    const farm = await prisma.farm.create({
      data: {
        ...validated,
        milkPricePerLiter: validated.milkPricePerLiter ?? 50,
        userId,
      },
    });

    return res.status(201).json({ success: true, message: 'Farm created successfully', data: farm });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const updateFarm = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const farmId = parsePositiveInt(req.params.id);
    if (!farmId) {
      return res.status(400).json({ success: false, message: 'Invalid farm ID' });
    }

    const access = await checkFarmAccess(req.user, farmId, 'OWNER');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    const validated = farmSchema.parse(req.body);
    const farm = await prisma.farm.update({
      where: { id: farmId },
      data: validated,
    });

    return res.json({ success: true, message: 'Farm updated successfully', data: farm });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const deleteFarm = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const farmId = parsePositiveInt(req.params.id);
    if (!farmId) {
      return res.status(400).json({ success: false, message: 'Invalid farm ID' });
    }

    const access = await checkFarmAccess(req.user, farmId, 'OWNER');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    await prisma.farm.delete({ where: { id: farmId } });
    return res.json({ success: true, message: 'Farm and associated data deleted successfully' });
  } catch (error) {
    next(error);
  }
};
