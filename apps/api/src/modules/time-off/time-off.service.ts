import { HttpError } from '../../middleware/error-handler.js';
import { localToUtc, localDayBoundsUtc } from '../../lib/time.js';
import { timeToMinutes } from '../../lib/time-input.js';
import type { CreateTimeOffInput } from './time-off.schemas.js';
import type { TimeOff } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { isExclusionViolation } from '../../lib/db-errors.js';

export const resolveTimeOffRange = (
  input: CreateTimeOffInput,
  timeZone: string,
): { startsAt: Date; endsAt: Date } => {
  let startsAt: Date;
  let endsAt: Date;

  switch (input.type) {
    case 'TIMED': {
      startsAt = localToUtc(input.date, timeToMinutes(input.startTime), timeZone);

      endsAt = localToUtc(input.date, timeToMinutes(input.endTime), timeZone);

      break;
    }

    case 'ALL_DAY': {
      const bounds = localDayBoundsUtc(input.date, timeZone);

      startsAt = bounds.start;
      endsAt = bounds.end;

      break;
    }

    case 'DATE_RANGE': {
      const startBounds = localDayBoundsUtc(input.startDate, timeZone);
      const endBounds = localDayBoundsUtc(input.endDate, timeZone);

      startsAt = startBounds.start;
      endsAt = endBounds.end;

      break;
    }

    default: {
      const exhaustiveCheck: never = input;
      throw new Error(`Unhandled TimeOff type: ${exhaustiveCheck}`);
    }
  }

  if (endsAt.getTime() <= startsAt.getTime()) {
    throw new HttpError(400, 'Invalid time off range', 'INVALID_TIME_RANGE');
  }

  return { startsAt, endsAt };
};

export const createTimeOff = async (
  providerId: string,
  input: CreateTimeOffInput,
): Promise<TimeOff> => {
  const provider = await prisma.user.findUnique({
    where: { id: providerId },
    select: { timezone: true },
  });

  if (!provider) throw new HttpError(401, 'Authentication required', 'UNAUTHORIZED');

  const { startsAt, endsAt } = resolveTimeOffRange(input, provider.timezone);

  if (endsAt.getTime() <= Date.now()) {
    throw new HttpError(400, 'Time off is in the past', 'TIME_OFF_IN_PAST');
  }

  try {
    return await prisma.timeOff.create({
      data: {
        providerId,
        startsAt,
        endsAt,
        reason: input.reason,
      },
    });
  } catch (e) {
    if (isExclusionViolation(e, 'time_off_no_overlap')) {
      throw new HttpError(409, 'Time off overlaps with an existing one', 'TIME_OFF_OVERLAP');
    }

    throw e;
  }
};

export const listOwnTimeOff = async (providerId: string): Promise<TimeOff[]> => {
  return await prisma.timeOff.findMany({
    where: {
      providerId,
      endsAt: {
        gt: new Date(),
      },
    },
    orderBy: {
      startsAt: 'asc',
    },
  });
};

export const deleteOwnTimeOff = async (providerId: string, id: string): Promise<void> => {
  const result = await prisma.timeOff.deleteMany({
    where: {
      id,
      providerId,
    },
  });

  if (result.count === 0) {
    throw new HttpError(404, 'Time off not found', 'NOT_FOUND');
  }
};
