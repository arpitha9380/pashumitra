import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { predictAnimalMilkYield, estimateAnimalHealthRisk, getFarmAiInsights } from '../services/aiService.js';
import { prisma } from '../utils/prisma.js';

export const getMilkPrediction = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parseInt(String(req.params.animalId), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const animal = await prisma.animal.findFirst({
      where: { id: animalId, ...(isFarmer ? { farm: { userId } } : {}) },
    });

    if (!animal) {
      return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });
    }

    const prediction = await predictAnimalMilkYield(animalId);
    if (!prediction) {
      return res.status(400).json({ success: false, message: 'Milk prediction only available for active female cattle' });
    }

    return res.json({ success: true, data: prediction });
  } catch (error) {
    next(error);
  }
};

export const getHealthRisk = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parseInt(String(req.params.animalId), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const animal = await prisma.animal.findFirst({
      where: { id: animalId, ...(isFarmer ? { farm: { userId } } : {}) },
    });

    if (!animal) {
      return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });
    }

    const risk = await estimateAnimalHealthRisk(animalId);
    if (!risk) {
      return res.status(400).json({ success: false, message: 'Health risk estimation not available for this animal' });
    }

    return res.json({ success: true, data: risk });
  } catch (error) {
    next(error);
  }
};

export const getInsights = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const insights = await getFarmAiInsights(isFarmer ? userId : undefined);
    return res.json({ success: true, data: insights });
  } catch (error) {
    next(error);
  }
};
