import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { monitoringPhotoSchema } from '../validators/index.js';
import { parsePositiveInt } from '../utils/params.js';
import { checkFarmAccess, getFarmWhereForUser } from '../utils/accessControl.js';

export const getMonitoringPhotos = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { category, startDate, endDate } = req.query;
    const farmId = parsePositiveInt(req.query.farmId);
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || 50), 10) || 50));

    if (farmId) {
      const access = await checkFarmAccess(req.user, farmId, 'READ');
      if (!access.allowed) {
        return res.status(access.status).json({ success: false, message: access.message });
      }
    }

    const whereClause: any = farmId ? { farmId } : { farm: getFarmWhereForUser(req.user) };
    if (category) whereClause.category = String(category);
    if (startDate || endDate) {
      whereClause.capturedAt = {};
      if (startDate) whereClause.capturedAt.gte = new Date(String(startDate));
      if (endDate) whereClause.capturedAt.lte = new Date(String(endDate));
    }

    const [photos, categoryGroups] = await Promise.all([
      prisma.farmMonitoringPhoto.findMany({
        where: whereClause,
        include: {
          farm: { select: { id: true, name: true, district: true, state: true } },
          uploadedBy: { select: { id: true, name: true, role: true, email: true } },
        },
        orderBy: { capturedAt: 'desc' },
        take: limit,
      }),
      prisma.farmMonitoringPhoto.groupBy({
        by: ['category'],
        where: farmId ? { farmId } : { farm: getFarmWhereForUser(req.user) },
        _count: { id: true },
      }),
    ]);

    return res.json({
      success: true,
      data: photos,
      summary: {
        totalPhotos: photos.length,
        categoryCounts: categoryGroups.reduce((acc: Record<string, number>, g) => {
          acc[g.category] = g._count.id;
          return acc;
        }, {}),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createMonitoringPhoto = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const validated = monitoringPhotoSchema.parse(req.body);

    const access = await checkFarmAccess(req.user, validated.farmId, 'WRITE');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    // Validate safe image data URL or https/http URL
    const isDataImage = /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(validated.imageUrl);
    const isHttpImage = /^https?:\/\//i.test(validated.imageUrl);
    if (!isDataImage && !isHttpImage) {
      return res.status(400).json({
        success: false,
        message: 'Photo must be a valid JPEG/PNG/WebP image upload or image URL',
      });
    }

    const photo = await prisma.farmMonitoringPhoto.create({
      data: {
        farmId: validated.farmId,
        uploadedById: userId,
        category: validated.category,
        title: validated.title,
        notes: validated.notes || null,
        imageUrl: validated.imageUrl,
        latitude: validated.latitude ?? null,
        longitude: validated.longitude ?? null,
        accuracyMeters: validated.accuracyMeters ?? null,
        locationLabel: validated.locationLabel || null,
        capturedAt: validated.capturedAt ? new Date(validated.capturedAt) : new Date(),
      },
      include: {
        farm: { select: { id: true, name: true, district: true, state: true } },
        uploadedBy: { select: { id: true, name: true, role: true, email: true } },
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Monitoring photograph uploaded successfully',
      data: photo,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const deleteMonitoringPhoto = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid photo ID' });

    const existing = await prisma.farmMonitoringPhoto.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Monitoring photo not found' });

    const access = await checkFarmAccess(req.user, existing.farmId, 'WRITE');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    await prisma.farmMonitoringPhoto.delete({ where: { id } });
    return res.json({ success: true, message: 'Monitoring photograph deleted' });
  } catch (error) {
    next(error);
  }
};
