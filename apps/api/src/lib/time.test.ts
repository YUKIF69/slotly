import { describe, expect, it } from 'vitest';
import { isValidTimeZone, localDayBoundsUtc, localToUtc } from './time.js';

describe('isValidTimeZone', () => {
  it.each([
    ['Europe/Kyiv', true],
    ['America/New_York', true],
    ['Asia/Tokyo', true],
    ['UTC', true],
    ['local', false],
    ['system', false],
    ['UTC+3', false],
    ['+03:00', false],
    ['Invalid/Timezone', false],
    ['', false],
  ])('timezone "%s" is valid: %s', (timeZone, expected) => {
    expect(isValidTimeZone(timeZone)).toBe(expected);
  });
});

describe('localToUtc', () => {
  it('converts winter time in Kyiv to UTC', () => {
    expect(localToUtc('2026-01-15', 540, 'Europe/Kyiv').toISOString()).toBe(
      '2026-01-15T07:00:00.000Z',
    );
  });

  it('converts summer time in Kyiv to UTC', () => {
    expect(localToUtc('2026-07-15', 540, 'Europe/Kyiv').toISOString()).toBe(
      '2026-07-15T06:00:00.000Z',
    );
  });

  it('shifts forward when local time falls into a DST gap', () => {
    expect(localToUtc('2026-03-29', 210, 'Europe/Kyiv').toISOString()).toBe(
      '2026-03-29T01:30:00.000Z',
    );
  });

  it('chooses the first occurrence of an ambiguous local time in Kyiv', () => {
    expect(localToUtc('2026-10-25', 210, 'Europe/Kyiv').toISOString()).toBe(
      '2026-10-25T00:30:00.000Z',
    );
  });

  it('chooses the first occurrence of an ambiguous local time in New York', () => {
    expect(localToUtc('2026-11-01', 90, 'America/New_York').toISOString()).toBe(
      '2026-11-01T05:30:00.000Z',
    );
  });

  it('handles 24:00 as the next local midnight', () => {
    expect(localToUtc('2026-07-15', 1440, 'Europe/Kyiv').toISOString()).toBe(
      '2026-07-15T21:00:00.000Z',
    );
  });

  it.each([-1, 1441, 1.5])('throws RangeError for invalid minute value %s', (minutes) => {
    expect(() => localToUtc('2026-07-15', minutes, 'Europe/Kyiv')).toThrow(RangeError);
  });

  it('throws RangeError for an invalid calendar date', () => {
    expect(() => localToUtc('2026-02-30', 540, 'Europe/Kyiv')).toThrow(RangeError);
  });

  it('throws RangeError for an invalid timezone', () => {
    expect(() => localToUtc('2026-07-15', 540, 'Invalid/Timezone')).toThrow(RangeError);
  });

  it('throws RangeError for an incorrectly formatted date', () => {
    expect(() => localToUtc('2026-1-1', 540, 'Europe/Kyiv')).toThrow(RangeError);
  });
});

describe('localDayBoundsUtc', () => {
  it('returns correct UTC boundaries for a normal winter day', () => {
    const result = localDayBoundsUtc('2026-01-15', 'Europe/Kyiv');

    expect(result.start.toISOString()).toBe('2026-01-14T22:00:00.000Z');
    expect(result.end.toISOString()).toBe('2026-01-15T22:00:00.000Z');

    expect((result.end.getTime() - result.start.getTime()) / 3_600_000).toBe(24);
  });

  it('returns a 23-hour day during the spring DST transition', () => {
    const result = localDayBoundsUtc('2026-03-29', 'Europe/Kyiv');

    expect(result.start.toISOString()).toBe('2026-03-28T22:00:00.000Z');
    expect(result.end.toISOString()).toBe('2026-03-29T21:00:00.000Z');

    expect((result.end.getTime() - result.start.getTime()) / 3_600_000).toBe(23);
  });

  it('returns a 25-hour day during the autumn DST transition', () => {
    const result = localDayBoundsUtc('2026-10-25', 'Europe/Kyiv');

    expect(result.start.toISOString()).toBe('2026-10-24T21:00:00.000Z');
    expect(result.end.toISOString()).toBe('2026-10-25T22:00:00.000Z');

    expect((result.end.getTime() - result.start.getTime()) / 3_600_000).toBe(25);
  });

  it('handles an ambiguous midnight in America/Havana', () => {
    const result = localDayBoundsUtc('2026-11-01', 'America/Havana');

    expect(result.start.toISOString()).toBe('2026-11-01T04:00:00.000Z');
    expect(result.end.toISOString()).toBe('2026-11-02T05:00:00.000Z');

    expect((result.end.getTime() - result.start.getTime()) / 3_600_000).toBe(25);
  });

  it('throws RangeError for an invalid calendar date', () => {
    expect(() => localDayBoundsUtc('2026-02-30', 'Europe/Kyiv')).toThrow(RangeError);
  });

  it('throws RangeError for an invalid timezone', () => {
    expect(() => localDayBoundsUtc('2026-07-15', 'Invalid/Timezone')).toThrow(RangeError);
  });

  it('throws RangeError for an incorrectly formatted date', () => {
    expect(() => localDayBoundsUtc('2026-1-1', 'Europe/Kyiv')).toThrow(RangeError);
  });
});
