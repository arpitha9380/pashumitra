import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { expenseSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { ExpenseCategory } from '../utils/enums.js';
import { parsePositiveInt } from '../utils/params.js';
import { checkFarmAccess, getFarmWhereForUser } from '../utils/accessControl.js';

export const getExpenses = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { category, farmId, startDate, endDate } = req.query;
    const page = Math.max(1, parseInt(String(req.query.page || 1), 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(String(req.query.limit || 20), 10) || 20));
    const skip = (page - 1) * limit;

    const whereClause: any = {
      farm: getFarmWhereForUser(req.user),
    };

    if (category) whereClause.category = category as ExpenseCategory;
    if (farmId) {
      const parsedFarmId = parsePositiveInt(farmId);
      if (parsedFarmId) whereClause.farmId = parsedFarmId;
    }
    if (startDate || endDate) {
      whereClause.expenseDate = {};
      if (startDate) whereClause.expenseDate.gte = new Date(String(startDate));
      if (endDate) whereClause.expenseDate.lte = new Date(String(endDate));
    }

    const [expenses, total] = await Promise.all([
      prisma.expense.findMany({
        where: whereClause,
        include: {
          farm: { select: { id: true, name: true, district: true } },
        },
        orderBy: { expenseDate: 'desc' },
        skip,
        take: limit,
      }),
      prisma.expense.count({ where: whereClause }),
    ]);

    return res.json({
      success: true,
      data: expenses,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createExpense = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const validated = expenseSchema.parse(req.body);

    const access = await checkFarmAccess(req.user, validated.farmId, 'WRITE');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    const expense = await prisma.expense.create({
      data: {
        farmId: validated.farmId,
        expenseDate: new Date(validated.expenseDate),
        category: validated.category,
        description: validated.description,
        amount: validated.amount,
      },
    });

    return res.status(201).json({ success: true, message: 'Expense record created', data: expense });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const updateExpense = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid expense ID' });

    const existing = await prisma.expense.findFirst({
      where: { id, farm: getFarmWhereForUser(req.user) },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Expense record not found' });

    const currentAccess = await checkFarmAccess(req.user, existing.farmId, 'WRITE');
    if (!currentAccess.allowed) {
      return res.status(currentAccess.status).json({ success: false, message: currentAccess.message });
    }

    const validated = expenseSchema.parse(req.body);

    const targetAccess = await checkFarmAccess(req.user, validated.farmId, 'WRITE');
    if (!targetAccess.allowed) {
      return res.status(targetAccess.status).json({ success: false, message: 'Invalid or unauthorized target Farm ID' });
    }

    const updated = await prisma.expense.update({
      where: { id },
      data: {
        farmId: validated.farmId,
        expenseDate: new Date(validated.expenseDate),
        category: validated.category,
        description: validated.description,
        amount: validated.amount,
      },
    });

    return res.json({ success: true, message: 'Expense record updated', data: updated });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    next(error);
  }
};

export const deleteExpense = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid expense ID' });

    const existing = await prisma.expense.findFirst({
      where: { id, farm: getFarmWhereForUser(req.user) },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Expense record not found' });

    const access = await checkFarmAccess(req.user, existing.farmId, 'WRITE');
    if (!access.allowed) {
      return res.status(access.status).json({ success: false, message: access.message });
    }

    await prisma.expense.delete({ where: { id } });
    return res.json({ success: true, message: 'Expense record deleted' });
  } catch (error) {
    next(error);
  }
};
