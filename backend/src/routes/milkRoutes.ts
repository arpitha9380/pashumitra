import { Router } from 'express';
import { getAllMilk, updateMilk, deleteMilk } from '../controllers/milkController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';

const router = Router();
router.use(authenticateJwt);

router.get('/', getAllMilk);
router.put('/:id', updateMilk);
router.delete('/:id', deleteMilk);

export default router;
