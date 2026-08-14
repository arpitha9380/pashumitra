import { Router } from 'express';
import { getSales, createSale } from '../controllers/salesController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';

const router = Router();
router.use(authenticateJwt);

router.get('/', getSales);
router.post('/', createSale);

export default router;
