import { z } from 'zod';
import { dateSchema } from '../../lib/time-input.js';

export const slotsQuerySchema = z.object({
  date: dateSchema.describe('YYYY-MM-DD, in the provider time zone'),
});

export const slotDtoSchema = z.object({
  start: z.string().datetime().describe('UTC, ISO 8601'),
  end: z.string().datetime().describe('UTC, ISO 8601'),
});

export const slotsResponseSchema = z.object({
  timeZone: z
    .string()
    .describe('Provider IANA time zone. Use this time zone to display local time to the customer.'),
  slots: z.array(slotDtoSchema),
});
