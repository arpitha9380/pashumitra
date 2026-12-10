import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { breedingSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { parsePositiveInt } from '../utils/params.js';
import { checkFarmAccess, getAnimalWhereForUser } from '../utils/accessControl.js';

export const getAnimalBreeding = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parsePositiveInt(req.params.animalId);
    if (!animalId) return res.status(400).json({ success: false, message: 'Invalid animal ID' });

    const records = await prisma.breedingRecord.findMany({
      where: {
        animalId,
        animal: getAnimalWhereForUser(req.user),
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
    const { status } = req.query;
    const farmId = parsePositiveInt(req.query.farmId);

    const animalFilter: any = { ...getAnimalWhereForUser(req.user) };
    if (farmId) animalFilter.farmId = farmId;

    const whereClause: any = {
      animal: animalFilter,
    };

    if (status) {
      whereClause.pregnancyStatus = status;
    }

    const records = await prisma.breedingRecord.findMany({
      where: whereClause,
      include: {
        animal: { select: { id: true, tagNumber: true, name: true, breed: true, species: true, farmId: true } },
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
    const animalIdParam = parsePositiveInt(req.params.animalId);
    const validated = breedingSchema.parse({ ...req.body, animalId: animalIdParam || req.body.animalId });

    const animal = await prisma.animal.findFirst({
      where: { id: validated.animalId, ...getAnimalWhereForUser(req.user) },
    });
    if (!animal) return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });

    const access = await checkFarmAccess(req.user, animal.farmId, 'WRITE');
    if (!access.allowed) return res.status(access.status).json({ success: false, message: access.message });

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
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid breeding record ID' });

    const existing = await prisma.breedingRecord.findFirst({
      where: { id, animal: getAnimalWhereForUser(req.user) },
      include: { animal: { select: { farmId: true } } },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Breeding record not found' });

    const access = await checkFarmAccess(req.user, existing.animal.farmId, 'WRITE');
    if (!access.allowed) return res.status(access.status).json({ success: false, message: access.message });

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
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid breeding record ID' });

    const existing = await prisma.breedingRecord.findFirst({
      where: { id, animal: getAnimalWhereForUser(req.user) },
      include: { animal: { select: { farmId: true } } },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Breeding record not found' });

    const access = await checkFarmAccess(req.user, existing.animal.farmId, 'WRITE');
    if (!access.allowed) return res.status(access.status).json({ success: false, message: access.message });

    await prisma.breedingRecord.delete({ where: { id } });
    return res.json({ success: true, message: 'Breeding record deleted' });
  } catch (error) {
    next(error);
  }
};
