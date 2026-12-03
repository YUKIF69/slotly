import rateLimit from 'express-rate-limit';
import { HttpError } from './error-handler.js';

export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new HttpError(429, 'Too many attempts, try again later', 'TOO_MANY_REQUESTS'));
  },
});

export const publicRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new HttpError(429, 'Too many attempts, try again later', 'TOO_MANY_REQUESTS'));
  },
});
