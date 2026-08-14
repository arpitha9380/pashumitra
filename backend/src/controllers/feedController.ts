import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { feedSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';

export const getAnimalFeed = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parseInt(String(req.params.animalId), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const records = await prisma.feedRecord.findMany({
      where: {
        animalId,
        ...(isFarmer ? { animal: { farm: { userId } } } : {}),
      },
      orderBy: { feedDate: 'desc' },
    });

    return res.json({ success: true, data: records });
  } catch (error) {
    next(error);
  }
};

export const getAllFeed = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const records = await prisma.feedRecord.findMany({
      where: isFarmer ? { animal: { farm: { userId } } } : {},
      include: {
        animal: { select: { id: true, tagNumber: true, name: true, breed: true } },
      },
      orderBy: { feedDate: 'desc' },
      take: 300,
    });

    return res.json({ success: true, data: records });
  } catch (error) {
    next(error);
  }
};

export const createFeed = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalIdParam = parseInt(String(req.params.animalId), 10);
    const validated = feedSchema.parse({ ...req.body, animalId: animalIdParam || req.body.animalId });
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const animal = await prisma.animal.findFirst({
      where: { id: validated.animalId, ...(isFarmer ? { farm: { userId } } : {}) },
    });
    if (!animal) return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });

    const record = await prisma.feedRecord.create({
      data: {
        animalId: validated.animalId,
        feedDate: new Date(validated.feedDate),
        feedType: validated.feedType,
        quantityKg: validated.quantityKg,
        cost: validated.cost,
        notes: validated.notes || null,
      },
    });

    return res.status(201).json({ success: true, message: 'Feed record added', data: record });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const updateFeed = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const existing = await prisma.feedRecord.findFirst({
      where: { id, ...(isFarmer ? { animal: { farm: { userId } } } : {}) },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Feed record not found' });

    const validated = feedSchema.parse(req.body);
    const updated = await prisma.feedRecord.update({
      where: { id },
      data: {
        feedDate: new Date(validated.feedDate),
        feedType: validated.feedType,
        quantityKg: validated.quantityKg,
        cost: validated.cost,
        notes: validated.notes || null,
      },
    });

    return res.json({ success: true, message: 'Feed record updated', data: updated });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const deleteFeed = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const existing = await prisma.feedRecord.findFirst({
      where: { id, ...(isFarmer ? { animal: { farm: { userId } } } : {}) },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Feed record not found' });

    await prisma.feedRecord.delete({ where: { id } });
    return res.json({ success: true, message: 'Feed record deleted' });
  } catch (error) {
    next(error);
  }
};
