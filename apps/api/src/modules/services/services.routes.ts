import { Router, type Request, type Response } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireRole } from '../../middleware/require-role.js';
import { HttpError } from '../../middleware/error-handler.js';
import {
  createServiceSchema,
  serviceIdParamsSchema,
  updateServiceSchema,
} from './services.schemas.js';
import { createService, listOwnServices, updateOwnService } from './services.service.js';

export const servicesRouter = Router();

servicesRouter.use(authenticate, requireRole('PROVIDER'));

servicesRouter.post('/', async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const input = createServiceSchema.parse(req.body);

  const service = await createService(req.user.id, input);

  res.status(201).json({ service });
});

servicesRouter.get('/mine', async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const service = await listOwnServices(req.user.id);

  res.status(200).json({ service });
});

servicesRouter.patch('/:id', async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const { id } = serviceIdParamsSchema.parse(req.params);
  const input = updateServiceSchema.parse(req.body);
  const service = await updateOwnService(req.user.id, id, input);
  res.status(200).json({ service });
});
