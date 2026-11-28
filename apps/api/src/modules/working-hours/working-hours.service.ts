import { Prisma, type WorkingHours } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../middleware/error-handler.js';
import type { ReplaceScheduleInput } from './working-hours.schemas.js';

export const replaceSchedule = async (
  providerId: string,
  intervals: ReplaceScheduleInput['intervals'],
): Promise<WorkingHours[]> => {
  try {
    return await prisma.$transaction(async (tx) => {
      await tx.workingHours.deleteMany({
        where: { providerId },
      });

      await tx.workingHours.createMany({
        data: intervals.map((interval) => ({
          ...interval,
          providerId,
        })),
      });

      return await tx.workingHours.findMany({
        where: { providerId },
        orderBy: [{ weekday: 'asc' }, { startMin: 'asc' }],
      });
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025')
      throw new HttpError(409, 'Schedule is being updated, try again', 'CONFLICT');

    throw e;
  }
};

export const getSchedule = async (providerId: string): Promise<WorkingHours[]> => {
  return await prisma.workingHours.findMany({
    where: { providerId },
    orderBy: [{ weekday: 'asc' }, { startMin: 'asc' }],
  });
};
