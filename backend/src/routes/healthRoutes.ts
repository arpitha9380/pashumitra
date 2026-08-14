import { Router } from 'express';
import { getAllHealthRecords, updateHealthRecord, deleteHealthRecord } from '../controllers/healthController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';

const router = Router();
router.use(authenticateJwt);

router.get('/', getAllHealthRecords);
router.put('/:id', updateHealthRecord);
router.delete('/:id', deleteHealthRecord);

export default router;
