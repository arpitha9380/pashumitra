import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { breedingSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';

export const getAnimalBreeding = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parseInt(String(req.params.animalId), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const records = await prisma.breedingRecord.findMany({
      where: {
        animalId,
        ...(isFarmer ? { animal: { farm: { userId } } } : {}),
      },
      orderBy: { breedingDate: 'desc' },
    });

    return res.json({ success: true, data: records });
  } catch (error) {
    next(error);
  }
};

export const getAllBreeding = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';
    const { status } = req.query;

    const whereClause: any = {
      ...(isFarmer ? { animal: { farm: { userId } } } : {}),
    };

    if (status) {
      whereClause.pregnancyStatus = status;
    }

    const records = await prisma.breedingRecord.findMany({
      where: whereClause,
      include: {
        animal: { select: { id: true, tagNumber: true, name: true, breed: true, species: true } },
      },
      orderBy: { breedingDate: 'desc' },
    });

    return res.json({ success: true, data: records });
  } catch (error) {
    next(error);
  }
};

export const createBreeding = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalIdParam = parseInt(String(req.params.animalId), 10);
    const validated = breedingSchema.parse({ ...req.body, animalId: animalIdParam || req.body.animalId });
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const animal = await prisma.animal.findFirst({
      where: { id: validated.animalId, ...(isFarmer ? { farm: { userId } } : {}) },
    });
    if (!animal) return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });

    const record = await prisma.breedingRecord.create({
      data: {
        animalId: validated.animalId,
        breedingDate: new Date(validated.breedingDate),
        method: validated.method,
        bullBreed: validated.bullBreed,
        pregnancyStatus: validated.pregnancyStatus || 'PENDING',
        expectedDeliveryDate: validated.expectedDeliveryDate ? new Date(validated.expectedDeliveryDate) : null,
        actualDeliveryDate: validated.actualDeliveryDate ? new Date(validated.actualDeliveryDate) : null,
        offspringCount: validated.offspringCount || 0,
        notes: validated.notes || null,
      },
    });

    return res.status(201).json({ success: true, message: 'Breeding record created', data: record });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const updateBreeding = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const existing = await prisma.breedingRecord.findFirst({
      where: { id, ...(isFarmer ? { animal: { farm: { userId } } } : {}) },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Breeding record not found' });

    const validated = breedingSchema.parse(req.body);

    const updated = await prisma.breedingRecord.update({
      where: { id },
      data: {
        breedingDate: new Date(validated.breedingDate),
        method: validated.method,
        bullBreed: validated.bullBreed,
        pregnancyStatus: validated.pregnancyStatus || existing.pregnancyStatus,
        expectedDeliveryDate: validated.expectedDeliveryDate ? new Date(validated.expectedDeliveryDate) : null,
        actualDeliveryDate: validated.actualDeliveryDate ? new Date(validated.actualDeliveryDate) : null,
        offspringCount: validated.offspringCount ?? existing.offspringCount,
        notes: validated.notes || null,
      },
    });

    return res.json({ success: true, message: 'Breeding record updated', data: updated });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const deleteBreeding = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const existing = await prisma.breedingRecord.findFirst({
      where: { id, ...(isFarmer ? { animal: { farm: { userId } } } : {}) },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Breeding record not found' });

    await prisma.breedingRecord.delete({ where: { id } });
    return res.json({ success: true, message: 'Breeding record deleted' });
  } catch (error) {
    next(error);
  }
};
