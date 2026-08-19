import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { milkSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';

export const getAnimalMilk = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parseInt(String(req.params.animalId), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const records = await prisma.milkProduction.findMany({
      where: {
        animalId,
        ...(isFarmer ? { animal: { farm: { userId } } } : {}),
      },
      orderBy: { productionDate: 'desc' },
    });

    return res.json({ success: true, data: records });
  } catch (error) {
    next(error);
  }
};

export const getAllMilk = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';
    const page = parseInt(String(req.query.page || 1), 10);
    const limit = parseInt(String(req.query.limit || 20), 10);
    const skip = (page - 1) * limit;

    const whereClause = isFarmer ? { animal: { farm: { userId } } } : {};

    const [records, total] = await Promise.all([
      prisma.milkProduction.findMany({
        where: whereClause,
        include: {
          animal: { select: { id: true, tagNumber: true, name: true, breed: true, species: true } },
        },
        orderBy: { productionDate: 'desc' },
        skip,
        take: limit,
      }),
      prisma.milkProduction.count({ where: whereClause }),
    ]);

    return res.json({
      success: true,
      data: records,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createMilk = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalIdParam = parseInt(String(req.params.animalId), 10);
    const validated = milkSchema.parse({ ...req.body, animalId: animalIdParam || req.body.animalId });
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const animal = await prisma.animal.findFirst({
      where: { id: validated.animalId, ...(isFarmer ? { farm: { userId } } : {}) },
    });
    if (!animal) return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });

    const totalLiters = validated.morningLiters + validated.eveningLiters;

    const record = await prisma.milkProduction.create({
      data: {
        animalId: validated.animalId,
        productionDate: new Date(validated.productionDate),
        morningLiters: validated.morningLiters,
        eveningLiters: validated.eveningLiters,
        totalLiters,
        quality: validated.quality || 'GOOD',
        notes: validated.notes || null,
      },
    });

    return res.status(201).json({ success: true, message: 'Milk production recorded', data: record });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const updateMilk = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const existing = await prisma.milkProduction.findFirst({
      where: { id, ...(isFarmer ? { animal: { farm: { userId } } } : {}) },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Milk production record not found' });

    const validated = milkSchema.parse(req.body);
    const totalLiters = validated.morningLiters + validated.eveningLiters;

    const updated = await prisma.milkProduction.update({
      where: { id },
      data: {
        productionDate: new Date(validated.productionDate),
        morningLiters: validated.morningLiters,
        eveningLiters: validated.eveningLiters,
        totalLiters,
        quality: validated.quality || 'GOOD',
        notes: validated.notes || null,
      },
    });

    return res.json({ success: true, message: 'Milk production record updated', data: updated });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const deleteMilk = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const existing = await prisma.milkProduction.findFirst({
      where: { id, ...(isFarmer ? { animal: { farm: { userId } } } : {}) },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Milk production record not found' });

    await prisma.milkProduction.delete({ where: { id } });
    return res.json({ success: true, message: 'Milk production record deleted' });
  } catch (error) {
    next(error);
  }
};
