import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { animalSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { Species, Gender, AnimalStatus } from '../utils/enums.js';

export const getAnimals = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const { search, species, breed, gender, status, farmId, sortBy, sortOrder, page = 1, limit = 100 } = req.query;

    const whereClause: any = {
      ...(isFarmer ? { farm: { userId } } : {}),
    };

    if (search) {
      whereClause.OR = [
        { tagNumber: { contains: String(search), mode: 'insensitive' } },
        { name: { contains: String(search), mode: 'insensitive' } },
      ];
    }

    if (species) whereClause.species = species as Species;
    if (breed) whereClause.breed = { contains: String(breed), mode: 'insensitive' };
    if (gender) whereClause.gender = gender as Gender;
    if (status) whereClause.status = status as AnimalStatus;
    if (farmId) whereClause.farmId = parseInt(String(farmId), 10);

    let orderBy: any = { createdAt: 'desc' };
    if (sortBy === 'age') {
      orderBy = { dateOfBirth: sortOrder === 'asc' ? 'desc' : 'asc' };
    } else if (sortBy === 'weight') {
      orderBy = { weight: sortOrder === 'desc' ? 'desc' : 'asc' };
    } else if (sortBy === 'tagNumber') {
      orderBy = { tagNumber: sortOrder === 'desc' ? 'desc' : 'asc' };
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [animals, total] = await Promise.all([
      prisma.animal.findMany({
        where: whereClause,
        include: {
          farm: { select: { id: true, name: true, district: true } },
          _count: { select: { milkRecords: true, healthRecords: true, vaccinations: true } },
        },
        orderBy,
        skip,
        take: Number(limit),
      }),
      prisma.animal.count({ where: whereClause }),
    ]);

    return res.json({
      success: true,
      data: animals,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAnimalById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const animalId = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const animal = await prisma.animal.findFirst({
      where: {
        id: animalId,
        ...(isFarmer ? { farm: { userId } } : {}),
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
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const validated = animalSchema.parse(req.body);

    const farm = await prisma.farm.findFirst({
      where: { id: validated.farmId, ...(isFarmer ? { userId } : {}) },
    });
    if (!farm) {
      return res.status(400).json({ success: false, message: 'Invalid or unauthorized Farm ID' });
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
    const animalId = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const existing = await prisma.animal.findFirst({
      where: { id: animalId, ...(isFarmer ? { farm: { userId } } : {}) },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });
    }

    const validated = animalSchema.parse(req.body);

    if (existing.status === 'SOLD' && validated.status === 'ACTIVE' && req.user?.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Only an Administrator can restore a SOLD animal back to ACTIVE status',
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
    const animalId = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const existing = await prisma.animal.findFirst({
      where: { id: animalId, ...(isFarmer ? { farm: { userId } } : {}) },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Animal not found or unauthorized' });
    }

    await prisma.animal.delete({ where: { id: animalId } });
    return res.json({ success: true, message: 'Animal deleted successfully' });
  } catch (error) {
    next(error);
  }
};
