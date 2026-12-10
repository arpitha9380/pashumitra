import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { saleSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { parsePositiveInt } from '../utils/params.js';
import { checkFarmAccess, getAnimalWhereForUser } from '../utils/accessControl.js';

export const getSales = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const farmId = parsePositiveInt(req.query.farmId);
    const animalFilter: any = { ...getAnimalWhereForUser(req.user) };
    if (farmId) animalFilter.farmId = farmId;

    const sales = await prisma.animalSale.findMany({
      where: { animal: animalFilter },
      include: {
        animal: { select: { id: true, tagNumber: true, name: true, breed: true, species: true, farmId: true } },
      },
      orderBy: { saleDate: 'desc' },
    });

    return res.json({ success: true, data: sales });
  } catch (error) {
    next(error);
  }
};

export const createSale = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const validated = saleSchema.parse(req.body);

    const animal = await prisma.animal.findFirst({
      where: { id: validated.animalId, ...getAnimalWhereForUser(req.user) },
    });
    if (!animal) return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });

    const access = await checkFarmAccess(req.user, animal.farmId, 'WRITE');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    if (animal.status === 'SOLD') {
      return res.status(400).json({ success: false, message: 'Animal has already been sold' });
    }

    const [sale] = await prisma.$transaction([
      prisma.animalSale.create({
        data: {
          animalId: validated.animalId,
          saleDate: new Date(validated.saleDate),
          buyerName: validated.buyerName,
          salePrice: validated.salePrice,
          reason: validated.reason || null,
          notes: validated.notes || null,
        },
      }),
      prisma.animal.update({
        where: { id: validated.animalId },
        data: { status: 'SOLD' },
      }),
    ]);

    return res.status(201).json({ success: true, message: 'Animal sale recorded and status updated to SOLD', data: sale });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};
