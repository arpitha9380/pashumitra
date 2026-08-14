import { Router } from 'express';
import { getAllBreeding, updateBreeding, deleteBreeding } from '../controllers/breedingController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';

const router = Router();
router.use(authenticateJwt);

router.get('/', getAllBreeding);
router.put('/:id', updateBreeding);
router.delete('/:id', deleteBreeding);

export default router;
