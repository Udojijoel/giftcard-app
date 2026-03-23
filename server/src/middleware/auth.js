import jwt from 'jsonwebtoken';
import { prisma } from '../services/prisma.js';
import { redis } from '../services/redis.js';
import { AppError } from '../utils/AppError.js';

/**
 * Authenticate JWT access token from Authorization header
 */
export const authenticate = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new AppError('Authentication required', 401);
    }

    const token = header.split(' ')[1];
    const blacklisted = await redis.get(`blacklist:${token}`);
    if (blacklisted) throw new AppError('Token has been revoked', 401);

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') throw new AppError('Session expired. Please log in again.', 401);
      throw new AppError('Invalid token', 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true, phone: true, email: true,
        full_name: true, role: true, kyc_status: true,
        is_frozen: true, is_active: true,
      },
    });

    if (!user || !user.is_active) throw new AppError('Account not found', 401);
    if (user.is_frozen) throw new AppError('Your account has been suspended. Contact support.', 403);

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Require ADMIN or SUPER_ADMIN role
 */
export const requireAdmin = (req, res, next) => {
  if (!req.user || !['ADMIN', 'SUPER_ADMIN'].includes(req.user.role)) {
    return next(new AppError('Admin access required', 403));
  }
  next();
};

/**
 * Require SUPER_ADMIN role
 */
export const requireSuperAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'SUPER_ADMIN') {
    return next(new AppError('Super admin access required', 403));
  }
  next();
};
