import { Router } from 'express';
import { authenticateJwt } from '../middleware/authMiddleware.js';
import {
  getWorkforce,
  createWorkforceMember,
  updateWorkforceMember,
  updateWorkforceStatus,
  deleteWorkforceMember,
} from '../controllers/workforceController.js';

const router = Router();
router.use(authenticateJwt);

router.get('/', getWorkforce);
router.post('/', createWorkforceMember);
router.put('/:id', updateWorkforceMember);
router.patch('/:id/status', updateWorkforceStatus);
router.delete('/:id', deleteWorkforceMember);

export default router;
