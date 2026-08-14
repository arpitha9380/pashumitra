import { Router } from 'express';
import { getAllFeed, updateFeed, deleteFeed } from '../controllers/feedController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';

const router = Router();
router.use(authenticateJwt);

router.get('/', getAllFeed);
router.put('/:id', updateFeed);
router.delete('/:id', deleteFeed);

export default router;
