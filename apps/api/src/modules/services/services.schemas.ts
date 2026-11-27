import { z } from 'zod';

export const createServiceSchema = z.object({
  name: z.string().trim().min(1).max(100),

  description: z.string().trim().max(1000).optional(),

  durationMin: z.number().int().min(5).max(480),

  priceCents: z.number().int().min(0).max(100_000_000),

  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/)
    .default('UAH'),
});

export const serviceSchema = z.object({
  id: z.string().uuid(),
  providerId: z.string().uuid(),
  name: z.string(),
  description: z.string().nullable(),
  durationMin: z.number().int(),
  priceCents: z.number().int(),
  currency: z.string(),
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const serviceIdParamsSchema = z.object({
  id: z.string().uuid(),
});

export const createServiceResponseSchema = z.object({
  service: serviceSchema,
});

export const listServicesResponseSchema = z.object({
  services: z.array(serviceSchema),
});

export const updateServiceSchema = createServiceSchema
  .partial()
  .extend({
    description: z.string().trim().max(1000).nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required',
  });

export const listServicesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  providerId: z.string().uuid().optional(),
});

export const publicServiceSchema = serviceSchema.extend({
  provider: z.object({
    id: z.string().uuid(),
    name: z.string(),
    timezone: z.string(),
  }),
});

export const paginationSchema = z.object({
  page: z.number().int(),
  limit: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});

export const listPublicServicesResponseSchema = z.object({
  services: z.array(publicServiceSchema),
  pagination: paginationSchema,
});

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
export type ListServicesQuery = z.infer<typeof listServicesQuerySchema>;
