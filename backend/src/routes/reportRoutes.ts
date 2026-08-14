import { Router } from 'express';
import { getReportsData } from '../controllers/reportController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';

const router = Router();
router.use(authenticateJwt);

router.get('/', getReportsData);

export default router;
