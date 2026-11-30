import { DateTime } from 'luxon';
import { z } from 'zod';

export const timeToMinutes = (time: string): number => {
  const hours = Number(time.slice(0, 2));
  const minutes = Number(time.slice(3, 5));

  return hours * 60 + minutes;
};

export const startTimeSchema = z
  .string()
  .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Invalid start time');

export const endTimeSchema = z
  .string()
  .regex(/^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/, 'Invalid end time');

export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format. Expected YYYY-MM-DD')
  .refine(
    (date) => {
      const parsed = DateTime.fromISO(date, { zone: 'UTC' });

      return parsed.isValid && parsed.toISODate() === date;
    },
    { message: 'Invalid calendar date' },
  );
