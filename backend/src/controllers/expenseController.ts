import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { expenseSchema } from '../validators/index.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { ExpenseCategory } from '../utils/enums.js';

export const getExpenses = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';
    const { category, farmId, startDate, endDate } = req.query;
    const page = parseInt(String(req.query.page || 1), 10);
    const limit = parseInt(String(req.query.limit || 20), 10);
    const skip = (page - 1) * limit;

    const whereClause: any = {
      ...(isFarmer ? { farm: { userId } } : {}),
    };

    if (category) whereClause.category = category as ExpenseCategory;
    if (farmId) whereClause.farmId = parseInt(String(farmId), 10);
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
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const farm = await prisma.farm.findFirst({
      where: { id: validated.farmId, ...(isFarmer ? { userId } : {}) },
    });
    if (!farm) return res.status(404).json({ success: false, message: 'Farm not found or unauthorized' });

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
    const id = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const existing = await prisma.expense.findFirst({
      where: { id, ...(isFarmer ? { farm: { userId } } : {}) },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Expense record not found' });

    const validated = expenseSchema.parse(req.body);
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
    const id = parseInt(String(req.params.id), 10);
    const userId = req.user?.id;
    const isFarmer = req.user?.role !== 'ADMIN';

    const existing = await prisma.expense.findFirst({
      where: { id, ...(isFarmer ? { farm: { userId } } : {}) },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Expense record not found' });

    await prisma.expense.delete({ where: { id } });
    return res.json({ success: true, message: 'Expense record deleted' });
  } catch (error) {
    next(error);
  }
};
