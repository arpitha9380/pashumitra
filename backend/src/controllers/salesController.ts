import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { saleSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';

export const getSales = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const sales = await prisma.animalSale.findMany({
      where: isFarmer ? { animal: { farm: { userId } } } : {},
      include: {
        animal: { select: { id: true, tagNumber: true, name: true, breed: true, species: true } },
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
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const animal = await prisma.animal.findFirst({
      where: { id: validated.animalId, ...(isFarmer ? { farm: { userId } } : {}) },
    });
    if (!animal) return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });

    if (animal.status === 'SOLD') {
      return res.status(400).json({ success: false, message: 'Animal has already been sold' });
    }

    // Database transaction: Create Sale & update animal status to SOLD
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
