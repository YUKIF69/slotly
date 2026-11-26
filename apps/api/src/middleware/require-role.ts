import type { RequestHandler } from 'express';
import type { Role } from '../generated/prisma/client.js';
import { HttpError } from './error-handler.js';

export const requireRole = (...roles: Role[]): RequestHandler => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new HttpError(401, 'Authentication required', 'UNAUTHORIZED'));
    }

    if (!roles.includes(req.user.role)) {
      return next(new HttpError(403, 'Insufficient permissions', 'FORBIDDEN'));
    }

    return next();
  };
};
