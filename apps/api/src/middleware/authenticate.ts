import type { RequestHandler } from 'express';
import { HttpError } from './error-handler.js';
import { verifyAccessToken } from '../modules/auth/tokens.js';

const unauthorized = (message: string) => new HttpError(401, message, 'UNAUTHORIZED');

export const authenticate: RequestHandler = async (req, _res, next) => {
  const header = req.get('authorization');

  if (!header?.startsWith('Bearer ')) {
    throw unauthorized('Authentication required');
  }

  const token = header.slice(7);

  try {
    req.user = await verifyAccessToken(token);
  } catch {
    throw unauthorized('Invalid or expired token');
  }

  next();
};
