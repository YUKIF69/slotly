import { errorResponseSchema, registry } from '../../docs/openapi.js';
import { scheduleDtoSchema } from './working-hours.schemas.js';

registry.registerPath({
  method: 'put',
  path: '/working-hours',
  tags: ['Working hours'],
  summary: 'Replace the weekly schedule',
  description:
    "Replaces the whole schedule atomically. Send all intervals, an empty array clears the schedule. Intervals of the same weekday must not overlap (touching is allowed). Times are in the provider's local time.",
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: scheduleDtoSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Schedule replaced',
      content: {
        'application/json': {
          schema: scheduleDtoSchema,
        },
      },
    },
    400: {
      description: 'Validation error, for example overlapping intervals',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
    401: {
      description: 'Missing, invalid or expired access token',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
    403: {
      description: 'Only providers can manage the schedule',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
    409: {
      description: 'Concurrent update, try again',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/working-hours',
  tags: ['Working hours'],
  summary: 'Get the weekly schedule',
  description: 'Returns the schedule in the same shape that PUT accepts.',
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: 'Current schedule',
      content: {
        'application/json': {
          schema: scheduleDtoSchema,
        },
      },
    },
    401: {
      description: 'Missing, invalid or expired access token',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
    403: {
      description: 'Only providers can manage the schedule',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
  },
});
