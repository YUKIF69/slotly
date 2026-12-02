import { DateTime } from 'luxon';
import type {
  BookedInterval,
  FindSlotsInput,
  SlotServiceParams,
  TimeInterval,
  WorkingInterval,
} from './availability.types.js';
import { localToUtc } from '../../lib/time.js';

export const getWorkingWindowsUtc = (
  date: string,
  timeZone: string,
  workingHours: WorkingInterval[],
): TimeInterval[] => {
  const weekday = DateTime.fromISO(date, { zone: 'UTC' }).weekday;

  return workingHours
    .filter((interval) => interval.weekday === weekday)
    .map((interval) => ({
      start: localToUtc(date, interval.startMin, timeZone),
      end: localToUtc(date, interval.endMin, timeZone),
    }))
    .filter((interval) => interval.end.getTime() > interval.start.getTime())
    .sort((a, b) => a.start.getTime() - b.start.getTime());
};

const overlaps = (aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean =>
  aStart.getTime() < bEnd.getTime() && bStart.getTime() < aEnd.getTime();

export const isSlotFree = (
  start: Date,
  service: SlotServiceParams,
  timeOff: TimeInterval[],
  bookings: BookedInterval[],
  now: Date,
): boolean => {
  if (start.getTime() < now.getTime()) {
    return false;
  }

  const slotEnd = new Date(start.getTime() + service.durationMin * 60_000);

  const extentEnd = new Date(slotEnd.getTime() + service.bufferMin * 60_000);

  const overlapsTimeOff = timeOff.some((interval) =>
    overlaps(start, slotEnd, interval.start, interval.end),
  );

  if (overlapsTimeOff) {
    return false;
  }

  const overlapsBooking = bookings.some((booking) => {
    const bookingExtentEnd = new Date(booking.end.getTime() + booking.bufferMin * 60_000);

    return overlaps(start, extentEnd, booking.start, bookingExtentEnd);
  });

  if (overlapsBooking) {
    return false;
  }

  return true;
};

export const findSlots = (input: FindSlotsInput): TimeInterval[] => {
  const { service } = input;

  if (
    !Number.isInteger(service.durationMin) ||
    service.durationMin <= 0 ||
    !Number.isInteger(service.slotStepMin) ||
    service.slotStepMin <= 0 ||
    !Number.isInteger(service.bufferMin) ||
    service.bufferMin < 0
  ) {
    throw new RangeError('Invalid service slot parameters');
  }

  const windows = getWorkingWindowsUtc(input.date, input.timeZone, input.workingHours);

  const durationMs = service.durationMin * 60_000;
  const stepMs = service.slotStepMin * 60_000;

  const slots: TimeInterval[] = [];

  for (const window of windows) {
    for (
      let candidateMs = window.start.getTime();
      candidateMs + durationMs <= window.end.getTime();
      candidateMs += stepMs
    ) {
      const start = new Date(candidateMs);
      const end = new Date(candidateMs + durationMs);

      if (isSlotFree(start, service, input.timeOff, input.bookings, input.now)) {
        slots.push({ start, end });
      }
    }
  }

  return slots.sort((a, b) => a.start.getTime() - b.start.getTime());
};
