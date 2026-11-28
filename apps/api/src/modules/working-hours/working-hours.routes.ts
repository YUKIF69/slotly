import { Router, type Request, type Response } from 'express';
import { requireRole } from '../../middleware/require-role.js';
import { authenticate } from '../../middleware/authenticate.js';
import { replaceScheduleSchema } from './working-hours.schemas.js';
import { getSchedule, replaceSchedule } from './working-hours.service.js';
import { toIntervalDto } from './working-hours.mapper.js';
import { HttpError } from '../../middleware/error-handler.js';

export const workingHoursRouter = Router();

workingHoursRouter.use(authenticate, requireRole('PROVIDER'));

workingHoursRouter.put('/', async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      },
    });
  }

  const input = replaceScheduleSchema.parse(req.body);
  const rows = await replaceSchedule(req.user.id, input.intervals);

  return res.status(200).json({ intervals: rows.map(toIntervalDto) });
});

workingHoursRouter.get('/', async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const rows = await getSchedule(req.user.id);

  return res.status(200).json({
    intervals: rows.map(toIntervalDto),
  });
});
