import { z } from 'zod';

// HH:mm -> minutes from midnight
const timeToMinutes = (time: string): number => {
  const hours = Number(time.slice(0, 2));
  const minutes = Number(time.slice(3, 5));

  return hours * 60 + minutes;
};

// Start: 00:00–23:59
const startTimeSchema = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Invalid start time');

// End: 00:00–23:59 or 24:00
const endTimeSchema = z.string().regex(/^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/, 'Invalid end time');

const scheduleIntervalSchema = z
  .object({
    weekday: z.number().int().min(1).max(7),
    start: startTimeSchema,
    end: endTimeSchema,
  })
  .transform(({ weekday, start, end }) => ({
    weekday,
    startMin: timeToMinutes(start),
    endMin: timeToMinutes(end),
  }))
  .refine((interval) => interval.endMin > interval.startMin, {
    message: 'End time must be after start time',
    path: ['end'],
  });

export const replaceScheduleSchema = z
  .object({
    intervals: z.array(scheduleIntervalSchema).max(28),
  })
  .superRefine(({ intervals }, ctx) => {
    // Group intervals by weekday
    const grouped = new Map<number, { startMin: number; endMin: number; index: number }[]>();

    intervals.forEach((interval, index) => {
      const dayIntervals = grouped.get(interval.weekday) ?? [];

      dayIntervals.push({
        startMin: interval.startMin,
        endMin: interval.endMin,
        index,
      });

      grouped.set(interval.weekday, dayIntervals);
    });

    // Check overlaps for each weekday
    for (const dayIntervals of grouped.values()) {
      const sorted = [...dayIntervals].sort((a, b) => a.startMin - b.startMin);

      for (let i = 1; i < sorted.length; i++) {
        const previous = sorted[i - 1];
        const current = sorted[i];

        if (!previous || !current) continue;

        if (current.startMin < previous.endMin) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Working intervals must not overlap',
            path: ['intervals', current.index, 'start'],
          });
        }
      }
    }
  });

export const scheduleIntervalDtoSchema = z.object({
  weekday: z.number().int().min(1).max(7).describe('1 = Monday, 7 = Sunday'),
  start: z.string().describe('HH:mm, for example 09:00'),
  end: z.string().describe('HH:mm, for example 13:00; 24:00 is also allowed'),
});

export const scheduleDtoSchema = z.object({
  intervals: z.array(scheduleIntervalDtoSchema),
});

export type ReplaceScheduleInput = z.infer<typeof replaceScheduleSchema>;
