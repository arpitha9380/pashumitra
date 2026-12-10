import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { milkSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { parsePositiveInt } from '../utils/params.js';
import { checkFarmAccess, getAnimalWhereForUser } from '../utils/accessControl.js';

export const getAnimalMilk = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parsePositiveInt(req.params.animalId);
    if (!animalId) return res.status(400).json({ success: false, message: 'Invalid animal ID' });

    const records = await prisma.milkProduction.findMany({
      where: {
        animalId,
        animal: getAnimalWhereForUser(req.user),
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
    const page = Math.max(1, parseInt(String(req.query.page || 1), 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(String(req.query.limit || 20), 10) || 20));
    const skip = (page - 1) * limit;
    const farmId = parsePositiveInt(req.query.farmId);

    const animalFilter: any = { ...getAnimalWhereForUser(req.user) };
    if (farmId) animalFilter.farmId = farmId;
    const whereClause = { animal: animalFilter };

    const [records, total] = await Promise.all([
      prisma.milkProduction.findMany({
        where: whereClause,
        include: {
          animal: { select: { id: true, tagNumber: true, name: true, breed: true, species: true, farmId: true } },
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
    const animalIdParam = parsePositiveInt(req.params.animalId);
    const validated = milkSchema.parse({ ...req.body, animalId: animalIdParam || req.body.animalId });

    const animal = await prisma.animal.findFirst({
      where: { id: validated.animalId, ...getAnimalWhereForUser(req.user) },
    });
    if (!animal) return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });

    const access = await checkFarmAccess(req.user, animal.farmId, 'WRITE');
    if (!access.allowed) return res.status(access.status).json({ success: false, message: access.message });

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
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid milk record ID' });

    const existing = await prisma.milkProduction.findFirst({
      where: { id, animal: getAnimalWhereForUser(req.user) },
      include: { animal: { select: { farmId: true } } },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Milk production record not found' });

    const access = await checkFarmAccess(req.user, existing.animal.farmId, 'WRITE');
    if (!access.allowed) return res.status(access.status).json({ success: false, message: access.message });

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
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid milk record ID' });

    const existing = await prisma.milkProduction.findFirst({
      where: { id, animal: getAnimalWhereForUser(req.user) },
      include: { animal: { select: { farmId: true } } },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Milk production record not found' });

    const access = await checkFarmAccess(req.user, existing.animal.farmId, 'WRITE');
    if (!access.allowed) return res.status(access.status).json({ success: false, message: access.message });

    await prisma.milkProduction.delete({ where: { id } });
    return res.json({ success: true, message: 'Milk production record deleted' });
  } catch (error) {
    next(error);
  }
};
