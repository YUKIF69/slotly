import { CookieOptions, type Response } from 'express';
import { env } from '../../config/env.js';

export const REFRESH_COOKIE = 'refresh_token';

const refreshCookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: env.NODE_ENV === 'production',
  path: '/api/v1/auth',
} satisfies CookieOptions;

export function setRefreshCookie(res: Response, token: string, expiresAt: Date): void {
  res.cookie(REFRESH_COOKIE, token, {
    ...refreshCookieOptions,
    expires: expiresAt,
  });
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE, refreshCookieOptions);
}
