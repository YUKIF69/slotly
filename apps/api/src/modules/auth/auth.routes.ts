import { Router, type Request, type Response } from 'express';
import { loginSchema, registerSchema } from './auth.schemas.js';
import { getCurrentUser, login, logout, logoutAll, refresh, register } from './auth.service.js';
import { clearRefreshCookie, REFRESH_COOKIE, setRefreshCookie } from './cookies.js';
import { authenticate } from '../../middleware/authenticate.js';
import { HttpError } from '../../middleware/error-handler.js';
import { authRateLimit } from '../../middleware/rate-limit.js';

export const authRouter = Router();

authRouter.post('/register', authRateLimit, async (req: Request, res: Response) => {
  const input = registerSchema.parse(req.body);

  const result = await register(input, { userAgent: req.get('user-agent') });

  setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);

  res.status(201).json({
    user: result.user,
    accessToken: result.accessToken,
  });
});

authRouter.post('/login', authRateLimit, async (req: Request, res: Response) => {
  const input = loginSchema.parse(req.body);

  const result = await login(input, { userAgent: req.get('user-agent') });

  setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);

  res.status(200).json({
    user: result.user,
    accessToken: result.accessToken,
  });
});

authRouter.post('/logout', async (req: Request, res: Response) => {
  const token = req.cookies?.[REFRESH_COOKIE];

  if (typeof token === 'string') await logout(token);

  clearRefreshCookie(res);

  res.status(204).send();
});

authRouter.post('/logout-all', authenticate, async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  await logoutAll(req.user.id);

  clearRefreshCookie(res);

  res.status(204).send();
});

authRouter.get('/me', authenticate, async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const user = await getCurrentUser(req.user.id);

  res.status(200).json({ user });
});

authRouter.post('/refresh', async (req: Request, res: Response) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE];

  if (typeof refreshToken !== 'string') {
    throw new HttpError(401, 'Invalid or expired refresh token', 'UNAUTHORIZED');
  }

  let result: Awaited<ReturnType<typeof refresh>>;

  try {
    result = await refresh(refreshToken);
  } catch (e) {
    if (e instanceof HttpError && e.status === 401) {
      clearRefreshCookie(res);
    }

    throw e;
  }

  setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);

  res.status(200).json({ accessToken: result.accessToken });
});
