import { Router } from 'express';
import {
  getDashboardSummary,
  getFarmComparison,
  getMilkProductionChart,
  getExpensesChart,
  getFeedConsumptionChart,
  getTopAnimalsChart,
  getAnimalBreedsChart,
} from '../controllers/dashboardController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';

const router = Router();
router.use(authenticateJwt);

router.get('/summary', getDashboardSummary);
router.get('/farm-comparison', getFarmComparison);
router.get('/milk-production', getMilkProductionChart);
router.get('/expenses', getExpensesChart);
router.get('/feed-consumption', getFeedConsumptionChart);
router.get('/top-animals', getTopAnimalsChart);
router.get('/breeds', getAnimalBreedsChart);

export default router;
