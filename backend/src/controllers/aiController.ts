import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { getFarmAiInsights } from '../services/aiService.js';
import { predictAnimalMilkYield } from '../ai/forecasting/milkForecast.js';
import { estimateAnimalHealthRisk } from '../ai/health/healthRisk.js';
import { detectAnomalies } from '../ai/health/anomalyDetection.js';
import { optimizeFeed } from '../ai/feed/feedOptimizer.js';
import { forecastFarmProfit } from '../ai/forecasting/profitForecast.js';
import { simulateFarmScenario } from '../ai/simulation/farmSimulator.js';
import { generateRecommendations } from '../ai/recommendations/recommendationEngine.js';
import { generateDailyBriefing } from '../ai/briefing/dailyBriefing.js';
import { handleCopilotQuery } from '../ai/copilot/farmCopilot.js';
import { generateAnimalProfile } from '../ai/utils/animalProfile.js';
import { generateFarmReportSummary } from '../ai/utils/reportGenerator.js';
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

export const getAnomalies = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const farmId = parseInt(String(req.query.farmId), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    if (isNaN(farmId)) {
      return res.status(400).json({ success: false, message: 'Valid farmId is required' });
    }

    if (isFarmer) {
      const farm = await prisma.farm.findFirst({ where: { id: farmId, userId } });
      if (!farm) {
         return res.status(403).json({ success: false, message: 'Unauthorized access to this farm' });
      }
    }

    const anomalies = await detectAnomalies(farmId);
    return res.json({ success: true, data: anomalies });
  } catch (error) {
    next(error);
  }
};

export const getProfitForecast = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const farmId = parseInt(String(req.query.farmId), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    if (isNaN(farmId)) {
      return res.status(400).json({ success: false, message: 'Valid farmId is required' });
    }

    if (isFarmer) {
      const farm = await prisma.farm.findFirst({ where: { id: farmId, userId } });
      if (!farm) {
         return res.status(403).json({ success: false, message: 'Unauthorized access to this farm' });
      }
    }

    const forecast = await forecastFarmProfit(farmId);
    if (!forecast) {
      return res.status(400).json({ success: false, message: 'Farm not found or insufficient data' });
    }

    return res.json({ success: true, data: forecast });
  } catch (error) {
    next(error);
  }
};

export const getFeedRecommendations = async (req: AuthRequest, res: Response, next: NextFunction) => {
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

    const recs = await optimizeFeed(animalId);
    if (!recs) {
      return res.status(400).json({ success: false, message: 'Feed optimization not available for this animal' });
    }

    return res.json({ success: true, data: recs });
  } catch (error) {
    next(error);
  }
};

export const simulateScenario = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { 
      farmId, 
      milkProductionChangePercent = 0,
      milkPriceChangePerLiter = 0,
      feedCostChangePercent = 0,
      feedConsumptionChangePercent = 0,
      sellAnimalsCount = 0,
      addAnimalsCount = 0
    } = req.body;
    
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    if (isNaN(farmId)) {
      return res.status(400).json({ success: false, message: 'Valid farmId is required' });
    }

    if (isFarmer) {
      const farm = await prisma.farm.findFirst({ where: { id: farmId, userId } });
      if (!farm) {
         return res.status(403).json({ success: false, message: 'Unauthorized access to this farm' });
      }
    }

    const result = await simulateFarmScenario({
      farmId,
      milkProductionChangePercent,
      milkPriceChangePerLiter,
      feedCostChangePercent,
      feedConsumptionChangePercent,
      sellAnimalsCount,
      addAnimalsCount
    });

    if (!result) {
      return res.status(400).json({ success: false, message: 'Simulation failed or farm not found' });
    }

    return res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const getRecommendations = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const farmId = parseInt(String(req.query.farmId), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    if (isNaN(farmId)) {
      return res.status(400).json({ success: false, message: 'Valid farmId is required' });
    }

    if (isFarmer) {
      const farm = await prisma.farm.findFirst({ where: { id: farmId, userId } });
      if (!farm) {
         return res.status(403).json({ success: false, message: 'Unauthorized access to this farm' });
      }
    }

    const recommendations = await generateRecommendations(farmId);
    return res.json({ success: true, data: recommendations });
  } catch (error) {
    next(error);
  }
};

export const getDailyBriefing = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const farmId = parseInt(String(req.query.farmId), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    if (isNaN(farmId)) {
      return res.status(400).json({ success: false, message: 'Valid farmId is required' });
    }

    if (isFarmer) {
      const farm = await prisma.farm.findFirst({ where: { id: farmId, userId } });
      if (!farm) {
         return res.status(403).json({ success: false, message: 'Unauthorized access to this farm' });
      }
    }

    // Try to fetch latest briefing for today
    const startOfDay = new Date();
    startOfDay.setHours(0,0,0,0);
    
    let briefing = await prisma.aIBriefing.findFirst({
       where: { farmId, date: { gte: startOfDay } },
       orderBy: { date: 'desc' }
    });

    if (!briefing) {
       // Generate new
       const generated = await generateDailyBriefing(farmId);
       return res.json({ success: true, data: generated });
    }

    return res.json({ success: true, data: { id: briefing.id, date: briefing.date, ...JSON.parse(briefing.content) } });
  } catch (error) {
    next(error);
  }
};

export const askCopilot = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { farmId, query, conversationId } = req.body;
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    if (!farmId || !query) {
      return res.status(400).json({ success: false, message: 'farmId and query are required' });
    }

    if (isFarmer) {
      const farm = await prisma.farm.findFirst({ where: { id: farmId, userId } });
      if (!farm) {
         return res.status(403).json({ success: false, message: 'Unauthorized access to this farm' });
      }
    }

    const response = await handleCopilotQuery(userId!, farmId, query, conversationId);
    return res.json({ success: true, data: response });
  } catch (error) {
    next(error);
  }
};

export const getAnimalProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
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

    const profile = await generateAnimalProfile(animalId);
    if (!profile) {
      return res.status(400).json({ success: false, message: 'AI Profile not available' });
    }

    return res.json({ success: true, data: profile });
  } catch (error) {
    next(error);
  }
};

export const getFarmReport = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const farmId = parseInt(String(req.body.farmId), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    if (isNaN(farmId)) {
      return res.status(400).json({ success: false, message: 'Valid farmId is required in body' });
    }

    if (isFarmer) {
      const farm = await prisma.farm.findFirst({ where: { id: farmId, userId } });
      if (!farm) {
         return res.status(403).json({ success: false, message: 'Unauthorized access to this farm' });
      }
    }

    const report = await generateFarmReportSummary(farmId);
    if (!report) {
      return res.status(400).json({ success: false, message: 'Report generation failed or farm not found' });
    }

    return res.json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
};






