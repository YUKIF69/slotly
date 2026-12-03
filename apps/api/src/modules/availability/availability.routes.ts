import { Router, type Request, type Response } from 'express';
import { publicRateLimit } from '../../middleware/rate-limit.js';
import { serviceIdParamsSchema } from '../services/services.schemas.js';
import { slotsQuerySchema } from './availability.schemas.js';
import { getServiceSlots } from './availability.service.js';
import { toSlotsDto } from './availability.mapper.js';

export const availabilityRouter = Router();

availabilityRouter.get('/:id/slots', publicRateLimit, async (req: Request, res: Response) => {
  const { id } = serviceIdParamsSchema.parse(req.params);
  const { date } = slotsQuerySchema.parse(req.query);

  const { timeZone, slots } = await getServiceSlots(id, date);

  res.setHeader('Cache-Control', 'no-store');

  res.status(200).json({
    timeZone,
    slots: toSlotsDto(slots),
  });
});
