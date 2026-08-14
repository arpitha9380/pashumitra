import { Router } from 'express';
import { getAllVaccinations, updateVaccination, deleteVaccination } from '../controllers/vaccinationController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';

const router = Router();
router.use(authenticateJwt);

router.get('/', getAllVaccinations);
router.put('/:id', updateVaccination);
router.delete('/:id', deleteVaccination);

export default router;
