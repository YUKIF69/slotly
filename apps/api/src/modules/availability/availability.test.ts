import { describe, expect, it } from 'vitest';
import { findSlots, getWorkingWindowsUtc, isSlotFree } from './availability.js';
import type {
  BookedInterval,
  FindSlotsInput,
  TimeInterval,
  WorkingInterval,
} from './availability.types.js';

const date = '2026-07-15';
const timeZone = 'Europe/Kyiv';
const now = new Date('2026-07-15T05:00:00.000Z');

const interval = (start: string, end: string): TimeInterval => ({
  start: new Date(start),
  end: new Date(end),
});

const booking = (start: string, end: string, bufferMin = 0): BookedInterval => ({
  ...interval(start, end),
  bufferMin,
});

const workingInterval = (startMin: number, endMin: number, weekday = 3): WorkingInterval => ({
  weekday,
  startMin,
  endMin,
});

const service = {
  durationMin: 60,
  bufferMin: 0,
  slotStepMin: 30,
};

const baseInput: FindSlotsInput = {
  date,
  timeZone,
  now,
  workingHours: [workingInterval(540, 720)],
  timeOff: [],
  bookings: [],
  service,
};

describe('getWorkingWindowsUtc', () => {
  it('returns working intervals for the requested weekday', () => {
    const result = getWorkingWindowsUtc(date, timeZone, [workingInterval(540, 720)]);

    expect(result).toEqual([interval('2026-07-15T06:00:00.000Z', '2026-07-15T09:00:00.000Z')]);
  });

  it('ignores intervals belonging to other weekdays', () => {
    const result = getWorkingWindowsUtc(date, timeZone, [
      workingInterval(540, 720, 2),
      workingInterval(600, 780, 4),
    ]);

    expect(result).toEqual([]);
  });

  it('returns an empty array when there are no working hours', () => {
    expect(getWorkingWindowsUtc(date, timeZone, [])).toEqual([]);
  });

  it('sorts working intervals by start time', () => {
    const result = getWorkingWindowsUtc(date, timeZone, [
      workingInterval(840, 1080),
      workingInterval(540, 780),
    ]);

    expect(result.map((item) => item.start.toISOString())).toEqual([
      '2026-07-15T06:00:00.000Z',
      '2026-07-15T11:00:00.000Z',
    ]);
  });

  it('converts working hours using the provider timezone', () => {
    const result = getWorkingWindowsUtc(date, 'Asia/Tokyo', [workingInterval(540, 600)]);

    expect(result).toEqual([interval('2026-07-15T00:00:00.000Z', '2026-07-15T01:00:00.000Z')]);
  });

  it('handles 24:00 as the next local midnight', () => {
    const result = getWorkingWindowsUtc(date, timeZone, [workingInterval(1380, 1440)]);

    expect(result).toEqual([interval('2026-07-15T20:00:00.000Z', '2026-07-15T21:00:00.000Z')]);
  });

  it('returns an empty array when a working interval starts in a DST gap', () => {
    const result = getWorkingWindowsUtc('2026-03-29', 'Europe/Kyiv', [
      {
        weekday: 7,
        startMin: 210,
        endMin: 240,
      },
    ]);

    expect(result).toEqual([]);
  });
});

describe('isSlotFree', () => {
  it('returns true when there are no conflicts', () => {
    expect(isSlotFree(new Date('2026-07-15T09:00:00.000Z'), service, [], [], now)).toBe(true);
  });

  it('returns false when the slot starts in the past', () => {
    expect(isSlotFree(new Date('2026-07-15T04:00:00.000Z'), service, [], [], now)).toBe(false);
  });

  it('returns true when the slot starts exactly at now', () => {
    expect(isSlotFree(new Date(now), service, [], [], now)).toBe(true);
  });

  it('returns false when the service overlaps time off', () => {
    expect(
      isSlotFree(
        new Date('2026-07-15T09:00:00.000Z'),
        service,
        [interval('2026-07-15T09:30:00.000Z', '2026-07-15T10:30:00.000Z')],
        [],
        now,
      ),
    ).toBe(false);
  });

  it('returns true when the service ends exactly when time off starts', () => {
    expect(
      isSlotFree(
        new Date('2026-07-15T09:00:00.000Z'),
        service,
        [interval('2026-07-15T10:00:00.000Z', '2026-07-15T11:00:00.000Z')],
        [],
        now,
      ),
    ).toBe(true);
  });

  it('returns false when the service and its buffer overlap a booking', () => {
    expect(
      isSlotFree(
        new Date('2026-07-15T09:00:00.000Z'),
        {
          ...service,
          bufferMin: 15,
        },
        [],
        [booking('2026-07-15T10:10:00.000Z', '2026-07-15T11:30:00.000Z')],
        now,
      ),
    ).toBe(false);
  });

  it('returns false when an existing booking buffer overlaps the candidate', () => {
    expect(
      isSlotFree(
        new Date('2026-07-15T09:00:00.000Z'),
        service,
        [],
        [booking('2026-07-15T08:00:00.000Z', '2026-07-15T08:50:00.000Z', 15)],
        now,
      ),
    ).toBe(false);
  });

  it('returns true when the candidate starts exactly after the booking buffer', () => {
    expect(
      isSlotFree(
        new Date('2026-07-15T09:00:00.000Z'),
        service,
        [],
        [booking('2026-07-15T08:00:00.000Z', '2026-07-15T08:45:00.000Z', 15)],
        now,
      ),
    ).toBe(true);
  });

  it('does not apply the new service buffer to time off conflicts', () => {
    expect(
      isSlotFree(
        new Date('2026-07-15T09:00:00.000Z'),
        {
          ...service,
          bufferMin: 30,
        },
        [interval('2026-07-15T10:15:00.000Z', '2026-07-15T11:00:00.000Z')],
        [],
        now,
      ),
    ).toBe(true);
  });

  it('allows the new service buffer to extend beyond working hours', () => {
    expect(
      isSlotFree(
        new Date('2026-07-15T09:00:00.000Z'),
        {
          ...service,
          bufferMin: 30,
        },
        [],
        [],
        now,
      ),
    ).toBe(true);
  });

  it('returns true when candidate and booking only touch at the boundary', () => {
    expect(
      isSlotFree(
        new Date('2026-07-15T09:00:00.000Z'),
        service,
        [],
        [booking('2026-07-15T10:00:00.000Z', '2026-07-15T11:00:00.000Z')],
        now,
      ),
    ).toBe(true);
  });
});

describe('findSlots', () => {
  it('generates slots starting at the beginning of the working window', () => {
    const result = findSlots(baseInput);

    expect(result).toHaveLength(5);
    expect(result.map((slot) => slot.start.toISOString())).toEqual([
      '2026-07-15T06:00:00.000Z',
      '2026-07-15T06:30:00.000Z',
      '2026-07-15T07:00:00.000Z',
      '2026-07-15T07:30:00.000Z',
      '2026-07-15T08:00:00.000Z',
    ]);
  });

  it('does not generate slots that do not fully fit into working hours', () => {
    const result = findSlots({
      ...baseInput,
      workingHours: [workingInterval(540, 600)],
    });

    expect(result).toHaveLength(1);
    expect(result[0]?.end.toISOString()).toBe('2026-07-15T07:00:00.000Z');
  });

  it('excludes slots overlapping time off', () => {
    const result = findSlots({
      ...baseInput,
      timeOff: [interval('2026-07-15T07:00:00.000Z', '2026-07-15T07:30:00.000Z')],
    });

    expect(result.map((slot) => slot.start.toISOString())).toEqual([
      '2026-07-15T06:00:00.000Z',
      '2026-07-15T07:30:00.000Z',
      '2026-07-15T08:00:00.000Z',
    ]);
  });

  it('excludes slots overlapping bookings', () => {
    const result = findSlots({
      ...baseInput,
      bookings: [booking('2026-07-15T07:00:00.000Z', '2026-07-15T08:00:00.000Z')],
    });

    expect(result.map((slot) => slot.start.toISOString())).toEqual([
      '2026-07-15T06:00:00.000Z',
      '2026-07-15T08:00:00.000Z',
    ]);
  });

  it('applies the service buffer when checking booking conflicts', () => {
    const result = findSlots({
      ...baseInput,
      service: {
        ...service,
        bufferMin: 30,
      },
      bookings: [booking('2026-07-15T07:45:00.000Z', '2026-07-15T08:00:00.000Z')],
    });

    expect(result.map((slot) => slot.start.toISOString())).toEqual([
      '2026-07-15T06:00:00.000Z',
      '2026-07-15T08:00:00.000Z',
    ]);
  });

  it('restarts the slot step for each working interval', () => {
    const result = findSlots({
      ...baseInput,
      workingHours: [workingInterval(540, 630), workingInterval(675, 795)],
      service: {
        durationMin: 30,
        bufferMin: 0,
        slotStepMin: 30,
      },
    });

    expect(result.map((slot) => slot.start.toISOString())).toEqual([
      '2026-07-15T06:00:00.000Z',
      '2026-07-15T06:30:00.000Z',
      '2026-07-15T07:00:00.000Z',
      '2026-07-15T08:15:00.000Z',
      '2026-07-15T08:45:00.000Z',
      '2026-07-15T09:15:00.000Z',
      '2026-07-15T09:45:00.000Z',
    ]);
  });

  it('does not require the service buffer to fit into working hours', () => {
    const result = findSlots({
      ...baseInput,
      workingHours: [workingInterval(540, 600)],
      service: {
        ...service,
        bufferMin: 30,
      },
    });

    expect(result).toHaveLength(1);
    expect(result[0]?.start.toISOString()).toBe('2026-07-15T06:00:00.000Z');
  });

  it('returns an empty array when the provider has no working hours that day', () => {
    const result = findSlots({
      ...baseInput,
      workingHours: [],
    });

    expect(result).toEqual([]);
  });

  it('returns an empty array when all candidates are in the past', () => {
    const result = findSlots({
      ...baseInput,
      now: new Date('2026-07-15T10:00:00.000Z'),
    });

    expect(result).toEqual([]);
  });

  it('throws when service parameters are invalid', () => {
    expect(() =>
      findSlots({
        ...baseInput,
        service: {
          durationMin: 0,
          bufferMin: 0,
          slotStepMin: 30,
        },
      }),
    ).toThrow(RangeError);

    expect(() =>
      findSlots({
        ...baseInput,
        service: {
          durationMin: 60,
          bufferMin: -1,
          slotStepMin: 30,
        },
      }),
    ).toThrow(RangeError);

    expect(() =>
      findSlots({
        ...baseInput,
        service: {
          durationMin: 60,
          bufferMin: 0,
          slotStepMin: 0,
        },
      }),
    ).toThrow(RangeError);
  });
});
