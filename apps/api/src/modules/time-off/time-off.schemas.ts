import { z } from 'zod';
import { dateSchema, endTimeSchema, startTimeSchema, timeToMinutes } from '../../lib/time-input.js';

const reasonSchema = z.string().trim().max(200).optional();

const timedTimeOffSchema = z.object({
  type: z.literal('TIMED'),
  date: dateSchema,
  startTime: startTimeSchema,
  endTime: endTimeSchema,
  reason: reasonSchema,
});

const allDayTimeOffSchema = z.object({
  type: z.literal('ALL_DAY'),
  date: dateSchema,
  reason: reasonSchema,
});

const dateRangeTimeOffSchema = z.object({
  type: z.literal('DATE_RANGE'),
  startDate: dateSchema,
  endDate: dateSchema,
  reason: reasonSchema,
});

export const timeOffIdParamsSchema = z.object({
  id: z.string().uuid(),
});

export const createTimeOffSchema = z
  .discriminatedUnion('type', [timedTimeOffSchema, allDayTimeOffSchema, dateRangeTimeOffSchema])
  .superRefine((data, ctx) => {
    switch (data.type) {
      case 'TIMED': {
        const startMinutes = timeToMinutes(data.startTime);
        const endMinutes = timeToMinutes(data.endTime);

        if (startMinutes >= endMinutes) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'End time must be after start time',
            path: ['endTime'],
          });
        }

        break;
      }

      case 'DATE_RANGE': {
        if (data.startDate > data.endDate) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'End date must be on or after start date',
            path: ['endDate'],
          });
        }

        const startTimestamp = Date.parse(`${data.startDate}T00:00:00.000Z`);

        const endTimestamp = Date.parse(`${data.endDate}T00:00:00.000Z`);

        const daysDifference = (endTimestamp - startTimestamp) / (24 * 60 * 60 * 1000);

        if (daysDifference > 365) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Date range must not exceed 366 days',
            path: ['endDate'],
          });
        }

        break;
      }

      case 'ALL_DAY':
        break;
    }
  });

export const timeOffDtoSchema = z.object({
  id: z.string().uuid(),
  startsAt: z.string().datetime().describe('UTC, ISO 8601'),
  endsAt: z.string().datetime().describe('UTC, ISO 8601'),
  reason: z.string().nullable(),
});

export const timeOffResponseSchema = z.object({ timeOff: timeOffDtoSchema });

export const listTimeOffResponseSchema = z.object({ timeOff: z.array(timeOffDtoSchema) });

export type CreateTimeOffInput = z.infer<typeof createTimeOffSchema>;
