import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { vaccinationSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { parsePositiveInt } from '../utils/params.js';
import { checkFarmAccess, getAnimalWhereForUser } from '../utils/accessControl.js';

export const getAnimalVaccinations = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parsePositiveInt(req.params.animalId);
    if (!animalId) return res.status(400).json({ success: false, message: 'Invalid animal ID' });

    const records = await prisma.vaccination.findMany({
      where: {
        animalId,
        animal: getAnimalWhereForUser(req.user),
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
    const { filter } = req.query;
    const farmId = parsePositiveInt(req.query.farmId);

    const now = new Date();
    const nextMonth = new Date();
    nextMonth.setDate(now.getDate() + 30);

    const animalFilter: any = { ...getAnimalWhereForUser(req.user) };
    if (farmId) animalFilter.farmId = farmId;

    const whereClause: any = {
      animal: animalFilter,
    };

    if (filter === 'upcoming') {
      whereClause.nextDueDate = { gte: now, lte: nextMonth };
    } else if (filter === 'overdue') {
      whereClause.nextDueDate = { lt: now };
    }

    const records = await prisma.vaccination.findMany({
      where: whereClause,
      include: {
        animal: { select: { id: true, tagNumber: true, name: true, breed: true, species: true, farmId: true } },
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
    const animalIdParam = parsePositiveInt(req.params.animalId);
    const validated = vaccinationSchema.parse({ ...req.body, animalId: animalIdParam || req.body.animalId });

    const animal = await prisma.animal.findFirst({
      where: { id: validated.animalId, ...getAnimalWhereForUser(req.user) },
    });
    if (!animal) return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });

    const access = await checkFarmAccess(req.user, animal.farmId, 'WRITE');
    if (!access.allowed) return res.status(access.status).json({ success: false, message: access.message });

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
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid vaccination ID' });

    const existing = await prisma.vaccination.findFirst({
      where: { id, animal: getAnimalWhereForUser(req.user) },
      include: { animal: { select: { farmId: true } } },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Vaccination record not found' });

    const access = await checkFarmAccess(req.user, existing.animal.farmId, 'WRITE');
    if (!access.allowed) return res.status(access.status).json({ success: false, message: access.message });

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
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid vaccination ID' });

    const existing = await prisma.vaccination.findFirst({
      where: { id, animal: getAnimalWhereForUser(req.user) },
      include: { animal: { select: { farmId: true } } },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Vaccination record not found' });

    const access = await checkFarmAccess(req.user, existing.animal.farmId, 'WRITE');
    if (!access.allowed) return res.status(access.status).json({ success: false, message: access.message });

    await prisma.vaccination.delete({ where: { id } });
    return res.json({ success: true, message: 'Vaccination record deleted' });
  } catch (error) {
    next(error);
  }
};
