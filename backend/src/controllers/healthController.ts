import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { healthSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { parsePositiveInt } from '../utils/params.js';
import { checkFarmAccess, getAnimalWhereForUser } from '../utils/accessControl.js';

export const getAnimalHealthRecords = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parsePositiveInt(req.params.animalId);
    if (!animalId) return res.status(400).json({ success: false, message: 'Invalid animal ID' });

    const animal = await prisma.animal.findFirst({
      where: { id: animalId, ...getAnimalWhereForUser(req.user) },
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
    const farmId = parsePositiveInt(req.query.farmId);
    const animalFilter: any = { ...getAnimalWhereForUser(req.user) };
    if (farmId) animalFilter.farmId = farmId;

    const records = await prisma.healthRecord.findMany({
      where: { animal: animalFilter },
      include: {
        animal: { select: { id: true, tagNumber: true, name: true, breed: true, species: true, farmId: true } },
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
    const animalIdParam = parsePositiveInt(req.params.animalId);
    const validated = healthSchema.parse({ ...req.body, animalId: animalIdParam || req.body.animalId });

    const animal = await prisma.animal.findFirst({
      where: { id: validated.animalId, ...getAnimalWhereForUser(req.user) },
    });
    if (!animal) return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });

    const access = await checkFarmAccess(req.user, animal.farmId, 'WRITE');
    if (!access.allowed) return res.status(access.status).json({ success: false, message: access.message });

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
    const recordId = parsePositiveInt(req.params.id);
    if (!recordId) return res.status(400).json({ success: false, message: 'Invalid record ID' });

    const existing = await prisma.healthRecord.findFirst({
      where: { id: recordId, animal: getAnimalWhereForUser(req.user) },
      include: { animal: { select: { farmId: true } } },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Record not found' });

    const access = await checkFarmAccess(req.user, existing.animal.farmId, 'WRITE');
    if (!access.allowed) return res.status(access.status).json({ success: false, message: access.message });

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
    const recordId = parsePositiveInt(req.params.id);
    if (!recordId) return res.status(400).json({ success: false, message: 'Invalid record ID' });

    const existing = await prisma.healthRecord.findFirst({
      where: { id: recordId, animal: getAnimalWhereForUser(req.user) },
      include: { animal: { select: { farmId: true } } },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Record not found' });

    const access = await checkFarmAccess(req.user, existing.animal.farmId, 'WRITE');
    if (!access.allowed) return res.status(access.status).json({ success: false, message: access.message });

    await prisma.healthRecord.delete({ where: { id: recordId } });
    return res.json({ success: true, message: 'Health record deleted' });
  } catch (error) {
    next(error);
  }
};
