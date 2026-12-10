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
import { parsePositiveInt } from '../utils/params.js';
import { checkFarmAccess, getAnimalWhereForUser } from '../utils/accessControl.js';

export const getMilkPrediction = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parsePositiveInt(req.params.animalId);
    if (!animalId) {
      return res.status(400).json({ success: false, message: 'Valid animalId is required' });
    }

    const animal = await prisma.animal.findFirst({
      where: { id: animalId, ...getAnimalWhereForUser(req.user) },
    });

    if (!animal) {
      return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });
    }

    const prediction = await predictAnimalMilkYield(animalId);
    if (!prediction) {
      return res.status(400).json({ success: false, message: 'Milk prediction only available for active female cattle with at least 5 milk logs' });
    }

    return res.json({ success: true, data: prediction });
  } catch (error) {
    next(error);
  }
};

export const getHealthRisk = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parsePositiveInt(req.params.animalId);
    if (!animalId) {
      return res.status(400).json({ success: false, message: 'Valid animalId is required' });
    }

    const animal = await prisma.animal.findFirst({
      where: { id: animalId, ...getAnimalWhereForUser(req.user) },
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
    const insights = await getFarmAiInsights(req.user);
    return res.json({ success: true, data: insights });
  } catch (error) {
    next(error);
  }
};

export const getAnomalies = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const farmId = parsePositiveInt(req.query.farmId);
    if (!farmId) {
      return res.status(400).json({ success: false, message: 'Valid farmId is required' });
    }

    const access = await checkFarmAccess(req.user, farmId, 'READ');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    const anomalies = await detectAnomalies(farmId);
    return res.json({ success: true, data: anomalies });
  } catch (error) {
    next(error);
  }
};

export const getProfitForecast = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const farmId = parsePositiveInt(req.query.farmId);
    if (!farmId) {
      return res.status(400).json({ success: false, message: 'Valid farmId is required' });
    }

    const access = await checkFarmAccess(req.user, farmId, 'READ');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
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
    const animalId = parsePositiveInt(req.params.animalId);
    if (!animalId) {
      return res.status(400).json({ success: false, message: 'Valid animalId is required' });
    }

    const animal = await prisma.animal.findFirst({
      where: { id: animalId, ...getAnimalWhereForUser(req.user) },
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
      addAnimalsCount = 0,
    } = req.body;

    const parsedFarmId = parsePositiveInt(farmId);
    if (!parsedFarmId) {
      return res.status(400).json({ success: false, message: 'Valid farmId is required' });
    }

    const access = await checkFarmAccess(req.user, parsedFarmId, 'READ');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    const result = await simulateFarmScenario({
      farmId: parsedFarmId,
      milkProductionChangePercent,
      milkPriceChangePerLiter,
      feedCostChangePercent,
      feedConsumptionChangePercent,
      sellAnimalsCount,
      addAnimalsCount,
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
    const farmId = parsePositiveInt(req.query.farmId);
    if (!farmId) {
      return res.status(400).json({ success: false, message: 'Valid farmId is required' });
    }

    const access = await checkFarmAccess(req.user, farmId, 'READ');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    const recommendations = await generateRecommendations(farmId);
    return res.json({ success: true, data: recommendations });
  } catch (error) {
    next(error);
  }
};

const VALID_REC_STATUSES = ['NEW', 'ACKNOWLEDGED', 'COMPLETED', 'DISMISSED'] as const;

export const updateRecommendationStatus = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Valid recommendation ID is required' });
    }

    const { status } = req.body;
    if (!VALID_REC_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid recommendation status' });
    }

    const existing = await prisma.aIRecommendation.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Recommendation not found' });
    }

    const access = await checkFarmAccess(req.user, existing.farmId, 'WRITE');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    const updated = await prisma.aIRecommendation.update({
      where: { id },
      data: { status },
    });

    return res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

export const getDailyBriefing = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const farmId = parsePositiveInt(req.query.farmId);
    if (!farmId) {
      return res.status(400).json({ success: false, message: 'Valid farmId is required' });
    }

    const access = await checkFarmAccess(req.user, farmId, 'READ');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const briefing = await prisma.aIBriefing.findFirst({
      where: { farmId, date: { gte: startOfDay } },
      orderBy: { date: 'desc' },
    });

    if (!briefing) {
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
    const { farmId, query, conversationId, scope } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    if (!query || typeof query !== 'string' || !query.trim()) {
      return res.status(400).json({ success: false, message: 'query is required' });
    }

    const parsedFarmId = farmId && farmId !== 'ALL' ? parsePositiveInt(farmId) : null;
    if (farmId && farmId !== 'ALL' && !parsedFarmId) {
      return res.status(400).json({ success: false, message: 'Valid farmId is required' });
    }

    if (parsedFarmId) {
      const access = await checkFarmAccess(req.user, parsedFarmId, 'READ');
      if (!access.allowed) {
        return res.status(access.status).json({ success: false, message: access.message });
      }
    }

    const response = await handleCopilotQuery(
      userId,
      parsedFarmId ?? null,
      query.trim(),
      conversationId,
      req.user,
      scope === 'ALL' ? 'ALL' : undefined
    );
    return res.json({ success: true, data: response });
  } catch (error) {
    next(error);
  }
};

export const getCopilotConversations = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const conversations = await prisma.aIConversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      take: 20,
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });

    return res.json({ success: true, data: conversations });
  } catch (error) {
    next(error);
  }
};

export const getAnimalProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parsePositiveInt(req.params.animalId);
    if (!animalId) {
      return res.status(400).json({ success: false, message: 'Valid animalId is required' });
    }

    const animal = await prisma.animal.findFirst({
      where: { id: animalId, ...getAnimalWhereForUser(req.user) },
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
    const farmId = parsePositiveInt(req.body.farmId);
    if (!farmId) {
      return res.status(400).json({ success: false, message: 'Valid farmId is required in body' });
    }

    const access = await checkFarmAccess(req.user, farmId, 'READ');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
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
