import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { adminUpdateUserSchema, farmAssignmentSchema } from '../validators/index.js';
import { parsePositiveInt } from '../utils/params.js';
import { checkFarmAccess, getFarmWhereForUser, isSuperAdmin } from '../utils/accessControl.js';

export const getPlatformOverview = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const [
      totalUsers,
      activeUsers,
      totalFarms,
      totalAnimals,
      totalWorkforce,
      totalMonitoringPhotos,
      totalAssignments,
      usersByRole,
      recentFarms,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.farm.count(),
      prisma.animal.count(),
      prisma.workforceMember.count(),
      prisma.farmMonitoringPhoto.count(),
      prisma.farmAssignment.count(),
      prisma.user.groupBy({ by: ['role'], _count: { id: true } }),
      prisma.farm.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          _count: { select: { animals: true, workforce: true, monitoringPhotos: true, assignments: true } },
        },
      }),
    ]);

    return res.json({
      success: true,
      data: {
        totalUsers,
        activeUsers,
        totalFarms,
        totalAnimals,
        totalWorkforce,
        totalMonitoringPhotos,
        totalAssignments,
        usersByRole: usersByRole.map((u) => ({ role: u.role, count: u._count.id })),
        recentFarms,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getPlatformUsers = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: { farms: true, farmAssignments: true },
        },
        farmAssignments: {
          include: {
            farm: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
};

export const updatePlatformUser = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid user ID' });

    const validated = adminUpdateUserSchema.parse(req.body);

    if (req.user?.id === id && validated.isActive === false) {
      return res.status(400).json({ success: false, message: 'Super Admin cannot deactivate their own account' });
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ success: false, message: 'User not found' });

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(validated.role !== undefined ? { role: validated.role } : {}),
        ...(validated.isActive !== undefined ? { isActive: validated.isActive } : {}),
        ...(validated.name !== undefined ? { name: validated.name } : {}),
        ...(validated.phone !== undefined ? { phone: validated.phone } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return res.json({ success: true, message: 'User updated successfully', data: updated });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const getFarmAssignments = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const farmId = parsePositiveInt(req.query.farmId);
    if (farmId) {
      const access = await checkFarmAccess(req.user, farmId, 'READ');
      if (!access.allowed) {
        return res.status(access.status).json({ success: false, message: access.message });
      }
    }

    const whereClause = farmId
      ? { farmId }
      : isSuperAdmin(req.user?.role)
      ? {}
      : { farm: getFarmWhereForUser(req.user) };

    const assignments = await prisma.farmAssignment.findMany({
      where: whereClause,
      include: {
        user: { select: { id: true, name: true, email: true, role: true, isActive: true } },
        farm: { select: { id: true, name: true, district: true } },
      },
      orderBy: { assignedAt: 'desc' },
    });

    return res.json({ success: true, data: assignments });
  } catch (error) {
    next(error);
  }
};

export const createFarmAssignment = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const validated = farmAssignmentSchema.parse(req.body);

    const access = await checkFarmAccess(req.user, validated.farmId, 'OWNER');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    let targetUser = null;
    if (validated.userId) {
      targetUser = await prisma.user.findUnique({ where: { id: validated.userId } });
    } else if (validated.userEmail) {
      targetUser = await prisma.user.findUnique({ where: { email: validated.userEmail } });
    }

    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Target user not found. Ask them to register an account first.' });
    }

    const assignment = await prisma.farmAssignment.upsert({
      where: {
        userId_farmId: { userId: targetUser.id, farmId: validated.farmId },
      },
      update: {
        role: validated.role,
        canEditRecords: validated.canEditRecords ?? true,
        canManageStaff: validated.canManageStaff ?? true,
      },
      create: {
        userId: targetUser.id,
        farmId: validated.farmId,
        role: validated.role,
        canEditRecords: validated.canEditRecords ?? true,
        canManageStaff: validated.canManageStaff ?? true,
      },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        farm: { select: { id: true, name: true, district: true } },
      },
    });

    return res.status(201).json({
      success: true,
      message: `Assigned ${targetUser.name} to ${assignment.farm.name}`,
      data: assignment,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const deleteFarmAssignment = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid assignment ID' });

    const existing = await prisma.farmAssignment.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Assignment not found' });

    const access = await checkFarmAccess(req.user, existing.farmId, 'OWNER');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    await prisma.farmAssignment.delete({ where: { id } });
    return res.json({ success: true, message: 'Farm assignment removed' });
  } catch (error) {
    next(error);
  }
};
