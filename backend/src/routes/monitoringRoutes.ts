import { Router } from 'express';
import { authenticateJwt } from '../middleware/authMiddleware.js';
import {
  getMonitoringPhotos,
  createMonitoringPhoto,
  deleteMonitoringPhoto,
} from '../controllers/monitoringController.js';

const router = Router();
router.use(authenticateJwt);

router.get('/', getMonitoringPhotos);
router.post('/', createMonitoringPhoto);
router.delete('/:id', deleteMonitoringPhoto);

export default router;
