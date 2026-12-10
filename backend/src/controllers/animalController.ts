import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { animalSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { Species, Gender, AnimalStatus } from '../utils/enums.js';
import { parsePositiveInt } from '../utils/params.js';
import {
  checkFarmAccess,
  ciContains,
  getAnimalWhereForUser,
  isSuperAdmin,
} from '../utils/accessControl.js';

export const getAnimals = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { search, species, breed, gender, status, farmId, sortBy, sortOrder, page = 1, limit = 100 } = req.query;

    const whereClause: any = {
      ...getAnimalWhereForUser(req.user),
    };

    if (search) {
      whereClause.OR = [
        { tagNumber: ciContains(String(search)) },
        { name: ciContains(String(search)) },
      ];
    }

    if (species) whereClause.species = species as Species;
    if (breed) whereClause.breed = ciContains(String(breed));
    if (gender) whereClause.gender = gender as Gender;
    if (status) whereClause.status = status as AnimalStatus;
    if (farmId) {
      const parsedFarmId = parsePositiveInt(farmId);
      if (parsedFarmId) whereClause.farmId = parsedFarmId;
    }

    let orderBy: any = { createdAt: 'desc' };
    if (sortBy === 'age') {
      orderBy = { dateOfBirth: sortOrder === 'asc' ? 'desc' : 'asc' };
    } else if (sortBy === 'weight') {
      orderBy = { weight: sortOrder === 'desc' ? 'desc' : 'asc' };
    } else if (sortBy === 'tagNumber') {
      orderBy = { tagNumber: sortOrder === 'desc' ? 'desc' : 'asc' };
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(500, Math.max(1, Number(limit) || 100));
    const skip = (pageNum - 1) * limitNum;

    const [animals, total] = await Promise.all([
      prisma.animal.findMany({
        where: whereClause,
        include: {
          farm: { select: { id: true, name: true, district: true } },
          _count: { select: { milkRecords: true, healthRecords: true, vaccinations: true } },
        },
        orderBy,
        skip,
        take: limitNum,
      }),
      prisma.animal.count({ where: whereClause }),
    ]);

    return res.json({
      success: true,
      data: animals,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAnimalById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parsePositiveInt(req.params.id);
    if (!animalId) {
      return res.status(400).json({ success: false, message: 'Invalid animal ID' });
    }

    const animal = await prisma.animal.findFirst({
      where: {
        id: animalId,
        ...getAnimalWhereForUser(req.user),
      },
      include: {
        farm: true,
        healthRecords: { orderBy: { recordDate: 'desc' } },
        vaccinations: { orderBy: { vaccinationDate: 'desc' } },
        feedRecords: { orderBy: { feedDate: 'desc' }, take: 30 },
        milkRecords: { orderBy: { productionDate: 'desc' }, take: 60 },
        breeding: { orderBy: { breedingDate: 'desc' } },
        sales: { orderBy: { saleDate: 'desc' } },
      },
    });

    if (!animal) {
      return res.status(404).json({ success: false, message: 'Animal not found' });
    }

    return res.json({ success: true, data: animal });
  } catch (error) {
    next(error);
  }
};

export const createAnimal = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const validated = animalSchema.parse(req.body);

    const access = await checkFarmAccess(req.user, validated.farmId, 'WRITE');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    const existingTag = await prisma.animal.findFirst({
      where: { farmId: validated.farmId, tagNumber: validated.tagNumber },
    });
    if (existingTag) {
      return res.status(400).json({ success: false, message: 'Animal tag number must be unique within farm' });
    }

    const animal = await prisma.animal.create({
      data: {
        farmId: validated.farmId,
        tagNumber: validated.tagNumber,
        name: validated.name,
        species: validated.species,
        breed: validated.breed,
        gender: validated.gender,
        dateOfBirth: new Date(validated.dateOfBirth),
        weight: validated.weight,
        color: validated.color,
        purchaseDate: new Date(validated.purchaseDate),
        purchasePrice: validated.purchasePrice,
        status: validated.status || 'ACTIVE',
      },
      include: { farm: true },
    });

    return res.status(201).json({ success: true, message: 'Animal created successfully', data: animal });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const updateAnimal = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parsePositiveInt(req.params.id);
    if (!animalId) {
      return res.status(400).json({ success: false, message: 'Invalid animal ID' });
    }

    const existing = await prisma.animal.findFirst({
      where: { id: animalId, ...getAnimalWhereForUser(req.user) },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });
    }

    const currentAccess = await checkFarmAccess(req.user, existing.farmId, 'WRITE');
    if (!currentAccess.allowed) {
      return res.status(currentAccess.status).json({ success: false, message: currentAccess.message });
    }

    const validated = animalSchema.parse(req.body);

    const targetAccess = await checkFarmAccess(req.user, validated.farmId, 'WRITE');
    if (!targetAccess.allowed) {
      return res.status(targetAccess.status).json({ success: false, message: 'Invalid or unauthorized target Farm ID' });
    }

    if (validated.tagNumber !== existing.tagNumber || validated.farmId !== existing.farmId) {
      const duplicateTag = await prisma.animal.findFirst({
        where: { farmId: validated.farmId, tagNumber: validated.tagNumber, NOT: { id: animalId } },
      });
      if (duplicateTag) {
        return res.status(400).json({ success: false, message: 'Animal tag number must be unique within farm' });
      }
    }

    if (existing.status === 'SOLD' && validated.status === 'ACTIVE' && !isSuperAdmin(req.user?.role)) {
      return res.status(403).json({
        success: false,
        message: 'Only a Super Admin can restore a SOLD animal back to ACTIVE status',
      });
    }

    const animal = await prisma.animal.update({
      where: { id: animalId },
      data: {
        farmId: validated.farmId,
        tagNumber: validated.tagNumber,
        name: validated.name,
        species: validated.species,
        breed: validated.breed,
        gender: validated.gender,
        dateOfBirth: new Date(validated.dateOfBirth),
        weight: validated.weight,
        color: validated.color,
        purchaseDate: new Date(validated.purchaseDate),
        purchasePrice: validated.purchasePrice,
        status: validated.status,
      },
    });

    return res.json({ success: true, message: 'Animal updated successfully', data: animal });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const deleteAnimal = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parsePositiveInt(req.params.id);
    if (!animalId) {
      return res.status(400).json({ success: false, message: 'Invalid animal ID' });
    }

    const existing = await prisma.animal.findFirst({
      where: { id: animalId, ...getAnimalWhereForUser(req.user) },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });
    }

    const access = await checkFarmAccess(req.user, existing.farmId, 'WRITE');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    await prisma.animal.delete({ where: { id: animalId } });
    return res.json({ success: true, message: 'Animal deleted successfully' });
  } catch (error) {
    next(error);
  }
};
