import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { farmSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';

export const getFarms = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const farms = await prisma.farm.findMany({
      where: isFarmer ? { userId } : {},
      include: {
        _count: {
          select: { animals: true, expenses: true },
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
    const farmId = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const farm = await prisma.farm.findFirst({
      where: {
        id: farmId,
        ...(isFarmer ? { userId } : {}),
      },
      include: {
        _count: {
          select: { animals: true, expenses: true },
        },
        animals: {
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!farm) {
      return res.status(404).json({ success: false, message: 'Farm not found' });
    }

    return res.json({ success: true, data: farm });
  } catch (error) {
    next(error);
  }
};

export const createFarm = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const validated = farmSchema.parse(req.body);
    const farm = await prisma.farm.create({
      data: {
        ...validated,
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
    const farmId = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const existing = await prisma.farm.findFirst({
      where: { id: farmId, ...(isFarmer ? { userId } : {}) },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Farm not found or unauthorized' });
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
    const farmId = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const existing = await prisma.farm.findFirst({
      where: { id: farmId, ...(isFarmer ? { userId } : {}) },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Farm not found or unauthorized' });
    }

    await prisma.farm.delete({ where: { id: farmId } });
    return res.json({ success: true, message: 'Farm and associated data deleted successfully' });
  } catch (error) {
    next(error);
  }
};
