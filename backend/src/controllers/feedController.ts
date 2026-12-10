import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { feedSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { parsePositiveInt } from '../utils/params.js';
import { checkFarmAccess, getAnimalWhereForUser } from '../utils/accessControl.js';

export const getAnimalFeed = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parsePositiveInt(req.params.animalId);
    if (!animalId) return res.status(400).json({ success: false, message: 'Invalid animal ID' });

    const records = await prisma.feedRecord.findMany({
      where: {
        animalId,
        animal: getAnimalWhereForUser(req.user),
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
    const page = Math.max(1, parseInt(String(req.query.page || 1), 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(String(req.query.limit || 20), 10) || 20));
    const skip = (page - 1) * limit;
    const farmId = parsePositiveInt(req.query.farmId);

    const animalFilter: any = { ...getAnimalWhereForUser(req.user) };
    if (farmId) animalFilter.farmId = farmId;
    const whereClause = { animal: animalFilter };

    const [records, total] = await Promise.all([
      prisma.feedRecord.findMany({
        where: whereClause,
        include: {
          animal: { select: { id: true, tagNumber: true, name: true, breed: true, farmId: true } },
        },
        orderBy: { feedDate: 'desc' },
        skip,
        take: limit,
      }),
      prisma.feedRecord.count({ where: whereClause }),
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

export const createFeed = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalIdParam = parsePositiveInt(req.params.animalId);
    const validated = feedSchema.parse({ ...req.body, animalId: animalIdParam || req.body.animalId });

    const animal = await prisma.animal.findFirst({
      where: { id: validated.animalId, ...getAnimalWhereForUser(req.user) },
    });
    if (!animal) return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });

    const access = await checkFarmAccess(req.user, animal.farmId, 'WRITE');
    if (!access.allowed) return res.status(access.status).json({ success: false, message: access.message });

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
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid feed record ID' });

    const existing = await prisma.feedRecord.findFirst({
      where: { id, animal: getAnimalWhereForUser(req.user) },
      include: { animal: { select: { farmId: true } } },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Feed record not found' });

    const access = await checkFarmAccess(req.user, existing.animal.farmId, 'WRITE');
    if (!access.allowed) return res.status(access.status).json({ success: false, message: access.message });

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
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid feed record ID' });

    const existing = await prisma.feedRecord.findFirst({
      where: { id, animal: getAnimalWhereForUser(req.user) },
      include: { animal: { select: { farmId: true } } },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Feed record not found' });

    const access = await checkFarmAccess(req.user, existing.animal.farmId, 'WRITE');
    if (!access.allowed) return res.status(access.status).json({ success: false, message: access.message });

    await prisma.feedRecord.delete({ where: { id } });
    return res.json({ success: true, message: 'Feed record deleted' });
  } catch (error) {
    next(error);
  }
};
