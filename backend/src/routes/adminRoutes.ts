import { Router } from 'express';
import { authenticateJwt, requireSuperAdmin, requireOwnerOrAbove } from '../middleware/authMiddleware.js';
import {
  getPlatformOverview,
  getPlatformUsers,
  updatePlatformUser,
  getFarmAssignments,
  createFarmAssignment,
  deleteFarmAssignment,
} from '../controllers/adminController.js';

const router = Router();
router.use(authenticateJwt);

// Super Admin platform-wide control endpoints
router.get('/overview', requireSuperAdmin, getPlatformOverview);
router.get('/users', requireSuperAdmin, getPlatformUsers);
router.patch('/users/:id', requireSuperAdmin, updatePlatformUser);

// Farm assignment management (Super Admin or Farm Owner for their farms)
router.get('/assignments', requireOwnerOrAbove, getFarmAssignments);
router.post('/assignments', requireOwnerOrAbove, createFarmAssignment);
router.delete('/assignments/:id', requireOwnerOrAbove, deleteFarmAssignment);

export default router;
