import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '../utils/enums.js';
import { isSuperAdmin, isFarmOwnerOrMultiManager } from '../utils/accessControl.js';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    role: Role;
    name: string;
  };
}

export const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('FATAL: JWT_SECRET environment variable is missing.');
  }
  return secret;
};

export const getRefreshSecret = (): string => {
  const refreshSecret = process.env.JWT_REFRESH_SECRET;
  if (refreshSecret) return refreshSecret;
  return getJwtSecret() + '_refresh';
};

export const authenticateJwt = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Authorization token missing or invalid' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const secret = getJwtSecret();
    const decoded = jwt.verify(token, secret) as { id: number; email: string; role: Role; name: string };
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};

export const requireSuperAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user || !isSuperAdmin(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Access denied: Super Admin privileges required' });
  }
  next();
};

export const requireAdmin = requireSuperAdmin;

export const requireOwnerOrAbove = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user || !isFarmOwnerOrMultiManager(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Access denied: Farm Owner or Multi-Farm Manager privileges required' });
  }
  next();
};
