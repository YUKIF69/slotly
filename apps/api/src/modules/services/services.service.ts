import { Prisma, type Service } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../middleware/error-handler.js';
import type { CreateServiceInput, UpdateServiceInput } from './services.schemas.js';

export const createService = async (
  providerId: string,
  input: CreateServiceInput,
): Promise<Service> => {
  return await prisma.service.create({
    data: {
      ...input,
      providerId,
    },
  });
};

export const listOwnServices = async (providerId: string): Promise<Service[]> => {
  return await prisma.service.findMany({
    where: { providerId },
    orderBy: { createdAt: 'desc' },
  });
};

export const updateOwnService = async (
  providerId: string,
  serviceId: string,
  input: UpdateServiceInput,
): Promise<Service> => {
  try {
    return await prisma.service.update({
      where: {
        id: serviceId,
        providerId,
      },
      data: input,
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') {
      throw new HttpError(404, 'Service not found', 'NOT_FOUND');
    }

    throw e;
  }
};
