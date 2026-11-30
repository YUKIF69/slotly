import { TimeOff } from '../../generated/prisma/client.js';

export const toTimeOffDto = (row: TimeOff) => {
  return {
    id: row.id,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    reason: row.reason,
  };
};
