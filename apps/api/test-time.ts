import { isValidTimeZone, localToUtc, localDayBoundsUtc } from './src/lib/time.js';

const zone = 'Europe/Kyiv';

console.log('Valid timezone:', isValidTimeZone(zone));
console.log('Invalid timezone:', isValidTimeZone('Invalid/Zone'));

const print = (label: string, date: Date) => {
  console.log(label, date.toISOString());
};

// Winter
print('Winter:', localToUtc('2026-01-15', 540, zone));

// Summer
print('Summer:', localToUtc('2026-07-15', 540, zone));

// 24:00 -> next day 00:00
print('24:00:', localToUtc('2026-12-01', 1440, zone));

// Spring DST gap
print('Spring DST:', localToUtc('2026-03-29', 210, zone));

// Autumn DST overlap
print('Autumn DST:', localToUtc('2026-10-25', 210, zone));

// Normal 24-hour day
console.log('Summer day:', localDayBoundsUtc('2026-07-15', zone));

// 23-hour day
console.log('Spring day:', localDayBoundsUtc('2026-03-29', zone));

// 25-hour day
console.log('Autumn day:', localDayBoundsUtc('2026-10-25', zone));
