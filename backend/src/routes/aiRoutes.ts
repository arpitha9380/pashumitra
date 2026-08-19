import { Router } from 'express';
import { authenticateJwt } from '../middleware/authMiddleware.js';
import { getMilkPrediction, getHealthRisk, getInsights } from '../controllers/aiController.js';

const router = Router();

router.use(authenticateJwt);

router.get('/insights', getInsights);
router.get('/predict-milk/:animalId', getMilkPrediction);
router.get('/health-risk/:animalId', getHealthRisk);

export default router;
