import { Router, type Request, type Response } from 'express';
import { prisma } from '../../lib/prisma.js';
import { z } from 'zod';
import { registry } from '../../docs/openapi.js';

export const healthRouter = Router();

healthRouter.get('/health', async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({ status: 'ok', db: 'up' });
  } catch {
    res.status(503).json({ status: 'degraded', db: 'down' });
  }
});

const healthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  db: z.enum(['up', 'down']),
});

registry.registerPath({
  method: 'get',
  path: '/health',
  tags: ['System'],
  summary: 'Health check',
  responses: {
    200: {
      description: 'Service is healthy',
      content: {
        'application/json': {
          schema: healthResponseSchema,
        },
      },
    },
    503: {
      description: 'Database unavailable',
      content: {
        'application/json': {
          schema: healthResponseSchema,
        },
      },
    },
  },
});
