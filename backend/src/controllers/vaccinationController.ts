import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { vaccinationSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';

export const getAnimalVaccinations = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parseInt(String(req.params.animalId), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const records = await prisma.vaccination.findMany({
      where: {
        animalId,
        ...(isFarmer ? { animal: { farm: { userId } } } : {}),
      },
      orderBy: { vaccinationDate: 'desc' },
    });

    return res.json({ success: true, data: records });
  } catch (error) {
    next(error);
  }
};

export const getAllVaccinations = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';
    const { filter } = req.query;

    const now = new Date();
    const nextMonth = new Date();
    nextMonth.setDate(now.getDate() + 30);

    const whereClause: any = {
      ...(isFarmer ? { animal: { farm: { userId } } } : {}),
    };

    if (filter === 'upcoming') {
      whereClause.nextDueDate = { gte: now, lte: nextMonth };
    } else if (filter === 'overdue') {
      whereClause.nextDueDate = { lt: now };
    }

    const records = await prisma.vaccination.findMany({
      where: whereClause,
      include: {
        animal: { select: { id: true, tagNumber: true, name: true, breed: true, species: true } },
      },
      orderBy: { nextDueDate: 'asc' },
    });

    return res.json({ success: true, data: records });
  } catch (error) {
    next(error);
  }
};

export const createVaccination = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalIdParam = parseInt(String(req.params.animalId), 10);
    const validated = vaccinationSchema.parse({ ...req.body, animalId: animalIdParam || req.body.animalId });
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const animal = await prisma.animal.findFirst({
      where: { id: validated.animalId, ...(isFarmer ? { farm: { userId } } : {}) },
    });
    if (!animal) return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });

    const record = await prisma.vaccination.create({
      data: {
        animalId: validated.animalId,
        vaccineName: validated.vaccineName,
        vaccinationDate: new Date(validated.vaccinationDate),
        nextDueDate: new Date(validated.nextDueDate),
        veterinarian: validated.veterinarian,
        notes: validated.notes || null,
      },
    });

    return res.status(201).json({ success: true, message: 'Vaccination record created', data: record });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const updateVaccination = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const existing = await prisma.vaccination.findFirst({
      where: { id, ...(isFarmer ? { animal: { farm: { userId } } } : {}) },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Vaccination record not found' });

    const validated = vaccinationSchema.parse(req.body);
    const updated = await prisma.vaccination.update({
      where: { id },
      data: {
        vaccineName: validated.vaccineName,
        vaccinationDate: new Date(validated.vaccinationDate),
        nextDueDate: new Date(validated.nextDueDate),
        veterinarian: validated.veterinarian,
        notes: validated.notes || null,
      },
    });

    return res.json({ success: true, message: 'Vaccination record updated', data: updated });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const deleteVaccination = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const existing = await prisma.vaccination.findFirst({
      where: { id, ...(isFarmer ? { animal: { farm: { userId } } } : {}) },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Vaccination record not found' });

    await prisma.vaccination.delete({ where: { id } });
    return res.json({ success: true, message: 'Vaccination record deleted' });
  } catch (error) {
    next(error);
  }
};
