import { DateTime } from 'luxon';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../middleware/error-handler.js';
import { BookedInterval, TimeInterval, WorkingInterval } from './availability.types.js';
import { MAX_BOOKING_HORIZON_DAYS, MAX_BUFFER_MIN } from '../../lib/slot-limits.js';
import { localDayBoundsUtc } from '../../lib/time.js';
import { BookingStatus } from '../../generated/prisma/enums.js';
import { findSlots } from './availability.js';

const MINUTES_TO_MS = 60_000;

export const getServiceSlots = async (
  serviceId: string,
  date: string,
  now: Date = new Date(),
): Promise<{ timeZone: string; slots: TimeInterval[] }> => {
  const service = await prisma.service.findFirst({
    where: { id: serviceId, isActive: true },
    select: {
      id: true,
      providerId: true,
      durationMin: true,
      bufferMin: true,
      slotStepMin: true,
      provider: {
        select: {
          timezone: true,
        },
      },
    },
  });

  if (!service) {
    throw new HttpError(404, 'Service not found', 'NOT_FOUND');
  }

  const timeZone = service.provider.timezone;

  const today = DateTime.fromJSDate(now, {
    zone: timeZone,
  }).toISODate();

  if (!today) {
    throw new HttpError(500, 'Could not resolve provider date', 'INTERNAL_ERROR');
  }

  const maxDate = DateTime.fromISO(today, {
    zone: 'UTC',
  })
    .plus({ days: MAX_BOOKING_HORIZON_DAYS })
    .toISODate();

  if (!maxDate || date < today || date > maxDate)
    throw new HttpError(400, 'Date is outside the booking horizon', 'DATE_OUT_OF_RANGE');

  const { start: dayStart, end: dayEnd } = localDayBoundsUtc(date, timeZone);

  const [workingHours, timeOff, bookings] = await Promise.all([
    prisma.workingHours.findMany({
      where: { providerId: service.providerId },
      select: { weekday: true, startMin: true, endMin: true },
    }),

    prisma.timeOff.findMany({
      where: { providerId: service.providerId, startsAt: { lt: dayEnd }, endsAt: { gt: dayStart } },
      select: { startsAt: true, endsAt: true },
    }),

    prisma.booking.findMany({
      where: {
        providerId: service.providerId,
        status: {
          in: [BookingStatus.PENDING, BookingStatus.CONFIRMED],
        },
        startsAt: {
          lt: new Date(dayEnd.getTime() + MAX_BUFFER_MIN * MINUTES_TO_MS),
        },
        endsAt: {
          gt: new Date(dayStart.getTime() - MAX_BUFFER_MIN * MINUTES_TO_MS),
        },
      },
      select: {
        startsAt: true,
        endsAt: true,
        bufferMin: true,
      },
    }),
  ]);

  const workingIntervals: WorkingInterval[] = workingHours.map(({ weekday, startMin, endMin }) => ({
    weekday,
    startMin,
    endMin,
  }));

  const timeOffIntervals: TimeInterval[] = timeOff.map(({ startsAt, endsAt }) => ({
    start: startsAt,
    end: endsAt,
  }));

  const bookedIntervals: BookedInterval[] = bookings.map(({ startsAt, endsAt, bufferMin }) => ({
    start: startsAt,
    end: endsAt,
    bufferMin,
  }));

  const slots = findSlots({
    date,
    timeZone,
    now,
    workingHours: workingIntervals,
    timeOff: timeOffIntervals,
    bookings: bookedIntervals,
    service: {
      durationMin: service.durationMin,
      bufferMin: service.bufferMin,
      slotStepMin: service.slotStepMin,
    },
  });

  return {
    timeZone,
    slots,
  };
};
