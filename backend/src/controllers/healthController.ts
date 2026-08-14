import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { healthSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';

export const getAnimalHealthRecords = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parseInt(String(req.params.animalId), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const animal = await prisma.animal.findFirst({
      where: { id: animalId, ...(isFarmer ? { farm: { userId } } : {}) },
    });
    if (!animal) return res.status(404).json({ success: false, message: 'Animal not found' });

    const records = await prisma.healthRecord.findMany({
      where: { animalId },
      orderBy: { recordDate: 'desc' },
    });

    return res.json({ success: true, data: records });
  } catch (error) {
    next(error);
  }
};

export const getAllHealthRecords = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const records = await prisma.healthRecord.findMany({
      where: isFarmer ? { animal: { farm: { userId } } } : {},
      include: {
        animal: { select: { id: true, tagNumber: true, name: true, breed: true, species: true } },
      },
      orderBy: { recordDate: 'desc' },
      take: 200,
    });

    return res.json({ success: true, data: records });
  } catch (error) {
    next(error);
  }
};

export const createHealthRecord = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalIdParam = parseInt(String(req.params.animalId), 10);
    const validated = healthSchema.parse({ ...req.body, animalId: animalIdParam || req.body.animalId });
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const animal = await prisma.animal.findFirst({
      where: { id: validated.animalId, ...(isFarmer ? { farm: { userId } } : {}) },
    });
    if (!animal) return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });

    const record = await prisma.healthRecord.create({
      data: {
        animalId: validated.animalId,
        recordDate: new Date(validated.recordDate),
        condition: validated.condition,
        symptoms: validated.symptoms,
        diagnosis: validated.diagnosis,
        treatment: validated.treatment,
        medicine: validated.medicine,
        veterinarian: validated.veterinarian,
        notes: validated.notes || null,
      },
    });

    return res.status(201).json({ success: true, message: 'Health record added', data: record });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const updateHealthRecord = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const recordId = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const existing = await prisma.healthRecord.findFirst({
      where: { id: recordId, ...(isFarmer ? { animal: { farm: { userId } } } : {}) },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Record not found' });

    const validated = healthSchema.parse(req.body);
    const updated = await prisma.healthRecord.update({
      where: { id: recordId },
      data: {
        recordDate: new Date(validated.recordDate),
        condition: validated.condition,
        symptoms: validated.symptoms,
        diagnosis: validated.diagnosis,
        treatment: validated.treatment,
        medicine: validated.medicine,
        veterinarian: validated.veterinarian,
        notes: validated.notes || null,
      },
    });

    return res.json({ success: true, message: 'Health record updated', data: updated });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const deleteHealthRecord = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const recordId = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const existing = await prisma.healthRecord.findFirst({
      where: { id: recordId, ...(isFarmer ? { animal: { farm: { userId } } } : {}) },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Record not found' });

    await prisma.healthRecord.delete({ where: { id: recordId } });
    return res.json({ success: true, message: 'Health record deleted' });
  } catch (error) {
    next(error);
  }
};
