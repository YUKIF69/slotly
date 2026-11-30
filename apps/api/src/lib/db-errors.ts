import { z } from 'zod';
import { Prisma } from '../generated/prisma/client.js';

const driverAdapterErrorSchema = z.object({
  driverAdapterError: z.object({
    cause: z.object({
      originalCode: z.string(),
      originalMessage: z.string().optional(),
    }),
  }),
});

export const isExclusionViolation = (error: unknown, constraintName: string): boolean => {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
    return false;
  }

  const parsed = driverAdapterErrorSchema.safeParse(error.meta);

  if (!parsed.success) {
    return false;
  }

  const { originalCode, originalMessage } = parsed.data.driverAdapterError.cause;

  return originalCode === '23P01' && originalMessage?.includes(constraintName) === true;
};
