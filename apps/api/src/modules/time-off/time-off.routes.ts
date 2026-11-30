import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireRole } from '../../middleware/require-role.js';
import { HttpError } from '../../middleware/error-handler.js';
import { createTimeOffSchema, timeOffIdParamsSchema } from './time-off.schemas.js';
import { createTimeOff, listOwnTimeOff, deleteOwnTimeOff } from './time-off.service.js';
import { toTimeOffDto } from './time-off.mapper.js';

export const timeOffRouter = Router();

timeOffRouter.use(authenticate, requireRole('PROVIDER'));

timeOffRouter.post('/', async (req, res) => {
  if (!req.user) {
    throw new HttpError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const input = createTimeOffSchema.parse(req.body);
  const timeOff = await createTimeOff(req.user.id, input);

  res.status(201).json({ timeOff: toTimeOffDto(timeOff) });
});

timeOffRouter.get('/', async (req, res) => {
  if (!req.user) {
    throw new HttpError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const rows = await listOwnTimeOff(req.user.id);

  res.status(200).json({ timeOff: rows.map(toTimeOffDto) });
});

timeOffRouter.delete('/:id', async (req, res) => {
  if (!req.user) {
    throw new HttpError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const { id } = timeOffIdParamsSchema.parse(req.params);

  await deleteOwnTimeOff(req.user.id, id);

  res.status(204).send();
});
