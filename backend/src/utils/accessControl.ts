import { prisma } from './prisma.js';

export interface AuthUserContext {
  id: number;
  email: string;
  role: string;
  name: string;
}

export const isSuperAdmin = (role?: string): boolean => {
  return role === 'SUPER_ADMIN' || role === 'ADMIN';
};

export const isFarmOwnerOrMultiManager = (role?: string): boolean => {
  return (
    isSuperAdmin(role) ||
    role === 'FARM_OWNER' ||
    role === 'MULTI_FARM_MANAGER' ||
    role === 'FARMER'
  );
};

export const isFarmSupervisorOnly = (role?: string): boolean => {
  return role === 'FARM_MANAGER' || role === 'SUPERVISOR';
};

/**
 * Returns Prisma where filter for Farm records accessible by the authenticated user.
 */
export const getFarmWhereForUser = (user?: AuthUserContext) => {
  if (!user) return { id: -1 };
  if (isSuperAdmin(user.role)) return {};
  return {
    OR: [
      { userId: user.id },
      { assignments: { some: { userId: user.id } } },
    ],
  };
};

/**
 * Returns Prisma where filter for Animal records accessible by the authenticated user.
 */
export const getAnimalWhereForUser = (user?: AuthUserContext) => {
  if (!user) return { id: -1 };
  if (isSuperAdmin(user.role)) return {};
  return {
    farm: getFarmWhereForUser(user),
  };
};

export type FarmAccessMode = 'READ' | 'WRITE' | 'MANAGE_STAFF' | 'OWNER';

/**
 * Verifies whether a user has the required level of access to a specific farm.
 */
export const checkFarmAccess = async (
  user: AuthUserContext | undefined,
  farmId: number,
  mode: FarmAccessMode = 'READ'
) => {
  if (!user) {
    return { allowed: false as const, status: 401, message: 'Unauthorized' };
  }

  const farm = await prisma.farm.findUnique({
    where: { id: farmId },
    include: {
      assignments: {
        where: { userId: user.id },
      },
    },
  });

  if (!farm) {
    return { allowed: false as const, status: 404, message: 'Farm not found' };
  }

  if (isSuperAdmin(user.role)) {
    return { allowed: true as const, farm, level: 'SUPER_ADMIN' };
  }

  if (farm.userId === user.id) {
    return { allowed: true as const, farm, level: 'OWNER' };
  }

  if (mode === 'OWNER') {
    return {
      allowed: false as const,
      status: 403,
      message: 'Only the farm owner or Super Admin can perform this action',
    };
  }

  const assignment = farm.assignments[0];
  if (!assignment) {
    return {
      allowed: false as const,
      status: 403,
      message: 'Unauthorized access: farm is outside your assignment',
    };
  }

  if (mode === 'WRITE' && !assignment.canEditRecords) {
    return {
      allowed: false as const,
      status: 403,
      message: 'Read-only assignment: edit permission is required',
    };
  }

  if (mode === 'MANAGE_STAFF' && !assignment.canManageStaff) {
    return {
      allowed: false as const,
      status: 403,
      message: 'Workforce management permission is required for this farm',
    };
  }

  return { allowed: true as const, farm, assignment, level: assignment.role };
};

/**
 * Returns a Prisma contains filter compatible with both PostgreSQL and SQLite fallback.
 */
export const ciContains = (value: string) => {
  const isSqlite = (process.env.DATABASE_URL || '').startsWith('file:');
  return isSqlite
    ? { contains: value }
    : { contains: value, mode: 'insensitive' as const };
};

