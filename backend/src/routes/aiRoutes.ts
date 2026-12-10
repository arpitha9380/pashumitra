import { Router } from 'express';
import { getMilkPrediction, getHealthRisk, getInsights, getAnomalies, getProfitForecast, getFeedRecommendations, simulateScenario, getRecommendations, updateRecommendationStatus, getDailyBriefing, askCopilot, getCopilotConversations, getAnimalProfile, getFarmReport } from '../controllers/aiController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateJwt);

router.get('/milk-forecast/:animalId', getMilkPrediction);
router.get('/predict-milk/:animalId', getMilkPrediction);
router.get('/health-risk/:animalId', getHealthRisk);
router.get('/insights', getInsights);
router.get('/anomalies', getAnomalies);
router.get('/profit-forecast', getProfitForecast);
router.get('/feed-recommendations/:animalId', getFeedRecommendations);
router.post('/simulation', simulateScenario);
router.get('/recommendations', getRecommendations);
router.patch('/recommendations/:id', updateRecommendationStatus);
router.get('/briefing', getDailyBriefing);
router.post('/copilot', askCopilot);
router.get('/conversations', getCopilotConversations);
router.get('/animal-profile/:animalId', getAnimalProfile);
router.post('/report', getFarmReport);

export default router;
