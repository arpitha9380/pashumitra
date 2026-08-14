import { Router } from 'express';
import { getAnimals, getAnimalById, createAnimal, updateAnimal, deleteAnimal } from '../controllers/animalController.js';
import { getAnimalHealthRecords, createHealthRecord } from '../controllers/healthController.js';
import { getAnimalVaccinations, createVaccination } from '../controllers/vaccinationController.js';
import { getAnimalFeed, createFeed } from '../controllers/feedController.js';
import { getAnimalMilk, createMilk } from '../controllers/milkController.js';
import { getAnimalBreeding, createBreeding } from '../controllers/breedingController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateJwt);

router.get('/', getAnimals);
router.post('/', createAnimal);
router.get('/:id', getAnimalById);
router.put('/:id', updateAnimal);
router.delete('/:id', deleteAnimal);

// Nested routes per requirements
router.get('/:animalId/health', getAnimalHealthRecords);
router.post('/:animalId/health', createHealthRecord);

router.get('/:animalId/vaccinations', getAnimalVaccinations);
router.post('/:animalId/vaccinations', createVaccination);

router.get('/:animalId/feed', getAnimalFeed);
router.post('/:animalId/feed', createFeed);

router.get('/:animalId/milk', getAnimalMilk);
router.post('/:animalId/milk', createMilk);

router.get('/:animalId/breeding', getAnimalBreeding);
router.post('/:animalId/breeding', createBreeding);

export default router;
