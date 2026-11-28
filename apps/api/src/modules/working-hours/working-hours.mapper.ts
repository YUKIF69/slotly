import type { WorkingHours } from '../../generated/prisma/client.js';

export const minutesToTime = (totalMinutes: number): string => {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

export const toIntervalDto = (row: WorkingHours) => {
  return {
    weekday: row.weekday,
    start: minutesToTime(row.startMin),
    end: minutesToTime(row.endMin),
  };
};
