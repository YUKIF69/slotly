import { DateTime, IANAZone } from 'luxon';

export const isValidTimeZone = (timeZone: string): boolean => {
  return !timeZone.startsWith('+') && !timeZone.startsWith('-') && IANAZone.isValidZone(timeZone);
};

const parseDate = (date: string): DateTime => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new RangeError('Invalid date format. Expected YYYY-MM-DD');
  }

  const parsed = DateTime.fromISO(date, { zone: 'UTC' });

  if (!parsed.isValid || parsed.toISODate() !== date) {
    throw new RangeError('Invalid calendar date');
  }

  return parsed;
};

export const localToUtc = (date: string, minutes: number, timeZone: string): Date => {
  if (!isValidTimeZone(timeZone)) {
    throw new RangeError('Invalid time zone');
  }

  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 1440) {
    throw new RangeError('Minutes must be an integer between 0 and 1440');
  }

  const parsedDate = parseDate(date);

  const targetDate = minutes === 1440 ? parsedDate.plus({ days: 1 }) : parsedDate;

  const targetMinutes = minutes === 1440 ? 0 : minutes;

  const localDateTime = DateTime.fromObject(
    {
      year: targetDate.year,
      month: targetDate.month,
      day: targetDate.day,
      hour: Math.floor(targetMinutes / 60),
      minute: targetMinutes % 60,
    },
    { zone: timeZone },
  );

  if (!localDateTime.isValid) {
    throw new RangeError(localDateTime.invalidExplanation ?? 'Invalid local date-time');
  }

  const ms = localDateTime.toMillis();

  const previousOffset = DateTime.fromMillis(ms - 24 * 60 * 60 * 1000, {
    zone: timeZone,
  }).offset;

  const currentOffset = localDateTime.offset;
  const offsetDifference = previousOffset - currentOffset;

  if (offsetDifference > 0) {
    const candidate = DateTime.fromMillis(ms - offsetDifference * 60 * 1000, { zone: timeZone });

    const matchesLocalTime =
      candidate.year === localDateTime.year &&
      candidate.month === localDateTime.month &&
      candidate.day === localDateTime.day &&
      candidate.hour === localDateTime.hour &&
      candidate.minute === localDateTime.minute;

    if (matchesLocalTime) {
      return candidate.toUTC().toJSDate();
    }
  }

  return localDateTime.toUTC().toJSDate();
};

export const localDayBoundsUtc = (date: string, timeZone: string): { start: Date; end: Date } => {
  if (!isValidTimeZone(timeZone)) {
    throw new RangeError('Invalid time zone');
  }

  const parsedDate = parseDate(date);
  const nextDate = parsedDate.plus({ days: 1 }).toISODate();

  if (!nextDate) {
    throw new RangeError('Unable to calculate next calendar date');
  }

  return {
    start: localToUtc(date, 0, timeZone),
    end: localToUtc(nextDate, 0, timeZone),
  };
};
