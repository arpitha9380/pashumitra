import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { workforceSchema } from '../validators/index.js';
import { parsePositiveInt } from '../utils/params.js';
import { checkFarmAccess, ciContains, getFarmWhereForUser } from '../utils/accessControl.js';

export const getWorkforce = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { status, position, search } = req.query;
    const farmId = parsePositiveInt(req.query.farmId);

    if (farmId) {
      const access = await checkFarmAccess(req.user, farmId, 'READ');
      if (!access.allowed) {
        return res.status(access.status).json({ success: false, message: access.message });
      }
    }

    const baseFarmFilter = farmId ? { farmId } : { farm: getFarmWhereForUser(req.user) };
    const whereClause: any = { ...baseFarmFilter };

    if (status) whereClause.status = String(status);
    if (position) whereClause.position = String(position);
    if (search) {
      whereClause.OR = [
        { name: ciContains(String(search)) },
        { staffCode: ciContains(String(search)) },
        { phone: ciContains(String(search)) },
        { responsibilities: ciContains(String(search)) },
      ];
    }

    const [members, allAccessibleMembers, accessibleFarms] = await Promise.all([
      prisma.workforceMember.findMany({
        where: whereClause,
        include: {
          farm: { select: { id: true, name: true, district: true } },
        },
        orderBy: [{ status: 'asc' }, { name: 'asc' }],
      }),
      prisma.workforceMember.findMany({
        where: { farm: getFarmWhereForUser(req.user) },
        select: { farmId: true, status: true, position: true },
      }),
      prisma.farm.findMany({
        where: getFarmWhereForUser(req.user),
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    const perFarmMap = new Map<number, { farmId: number; farmName: string; total: number; active: number }>();
    for (const f of accessibleFarms) {
      perFarmMap.set(f.id, { farmId: f.id, farmName: f.name, total: 0, active: 0 });
    }
    const positionCounts: Record<string, number> = {};
    let activeWorkers = 0;
    let inactiveWorkers = 0;
    let onLeaveWorkers = 0;

    for (const m of allAccessibleMembers) {
      if (m.status === 'ACTIVE') activeWorkers++;
      else if (m.status === 'INACTIVE') inactiveWorkers++;
      else if (m.status === 'ON_LEAVE') onLeaveWorkers++;

      positionCounts[m.position] = (positionCounts[m.position] || 0) + 1;
      const entry = perFarmMap.get(m.farmId);
      if (entry) {
        entry.total++;
        if (m.status === 'ACTIVE') entry.active++;
      }
    }

    return res.json({
      success: true,
      data: members,
      summary: {
        totalWorkers: allAccessibleMembers.length,
        activeWorkers,
        inactiveWorkers,
        onLeaveWorkers,
        perFarmCounts: Array.from(perFarmMap.values()),
        positionCounts,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createWorkforceMember = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const validated = workforceSchema.parse(req.body);

    const access = await checkFarmAccess(req.user, validated.farmId, 'MANAGE_STAFF');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    const duplicate = await prisma.workforceMember.findFirst({
      where: { farmId: validated.farmId, staffCode: validated.staffCode },
    });
    if (duplicate) {
      return res.status(400).json({ success: false, message: 'Staff ID/code must be unique within the farm' });
    }

    const member = await prisma.workforceMember.create({
      data: {
        farmId: validated.farmId,
        staffCode: validated.staffCode,
        name: validated.name,
        phone: validated.phone,
        email: validated.email || null,
        position: validated.position,
        responsibilities: validated.responsibilities,
        joiningDate: new Date(validated.joiningDate),
        status: validated.status || 'ACTIVE',
        notes: validated.notes || null,
      },
      include: {
        farm: { select: { id: true, name: true, district: true } },
      },
    });

    return res.status(201).json({ success: true, message: 'Staff member registered', data: member });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const updateWorkforceMember = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid staff member ID' });

    const existing = await prisma.workforceMember.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Staff member not found' });

    const currentAccess = await checkFarmAccess(req.user, existing.farmId, 'MANAGE_STAFF');
    if (!currentAccess.allowed) {
      return res.status(currentAccess.status).json({ success: false, message: currentAccess.message });
    }

    const validated = workforceSchema.parse(req.body);
    const targetAccess = await checkFarmAccess(req.user, validated.farmId, 'MANAGE_STAFF');
    if (!targetAccess.allowed) {
      return res.status(targetAccess.status).json({ success: false, message: 'Unauthorized target farm' });
    }

    if (validated.staffCode !== existing.staffCode || validated.farmId !== existing.farmId) {
      const duplicate = await prisma.workforceMember.findFirst({
        where: { farmId: validated.farmId, staffCode: validated.staffCode, NOT: { id } },
      });
      if (duplicate) {
        return res.status(400).json({ success: false, message: 'Staff ID/code must be unique within the farm' });
      }
    }

    const updated = await prisma.workforceMember.update({
      where: { id },
      data: {
        farmId: validated.farmId,
        staffCode: validated.staffCode,
        name: validated.name,
        phone: validated.phone,
        email: validated.email || null,
        position: validated.position,
        responsibilities: validated.responsibilities,
        joiningDate: new Date(validated.joiningDate),
        status: validated.status || existing.status,
        notes: validated.notes || null,
      },
      include: {
        farm: { select: { id: true, name: true, district: true } },
      },
    });

    return res.json({ success: true, message: 'Staff record updated', data: updated });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const updateWorkforceStatus = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid staff member ID' });

    const { status } = req.body;
    if (!['ACTIVE', 'INACTIVE', 'ON_LEAVE'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid workforce status' });
    }

    const existing = await prisma.workforceMember.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Staff member not found' });

    const access = await checkFarmAccess(req.user, existing.farmId, 'MANAGE_STAFF');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    const updated = await prisma.workforceMember.update({
      where: { id },
      data: { status },
    });

    return res.json({ success: true, message: 'Staff status updated', data: updated });
  } catch (error) {
    next(error);
  }
};

export const deleteWorkforceMember = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid staff member ID' });

    const existing = await prisma.workforceMember.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Staff member not found' });

    const access = await checkFarmAccess(req.user, existing.farmId, 'MANAGE_STAFF');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    await prisma.workforceMember.delete({ where: { id } });
    return res.json({ success: true, message: 'Staff member removed' });
  } catch (error) {
    next(error);
  }
};
