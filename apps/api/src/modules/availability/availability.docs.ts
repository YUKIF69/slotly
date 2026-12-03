import { errorResponseSchema, registry } from '../../docs/openapi.js';
import { MAX_BOOKING_HORIZON_DAYS } from '../../lib/slot-limits.js';

import { serviceIdParamsSchema } from '../services/services.schemas.js';

import { slotsQuerySchema, slotsResponseSchema } from './availability.schemas.js';

registry.registerPath({
  method: 'get',
  path: '/services/{id}/slots',
  tags: ['Availability'],
  summary: 'List free slots for a service on a date',
  description: `Public, no authentication. Slot times are in UTC, show them in the provider's time zone (the timeZone field). The date must be today (in the provider's time zone) or up to ${MAX_BOOKING_HORIZON_DAYS} days ahead. Returns an empty list when the provider does not work that day. Booked time and time off are not revealed. Limited to 60 requests per minute per IP.`,
  request: {
    params: serviceIdParamsSchema,
    query: slotsQuerySchema,
  },
  responses: {
    200: {
      description: 'Free slots',
      content: {
        'application/json': {
          schema: slotsResponseSchema,
        },
      },
    },
    400: {
      description:
        'Invalid parameters (VALIDATION_ERROR) or date outside the booking horizon (DATE_OUT_OF_RANGE)',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
    404: {
      description: 'Service not found or inactive',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
    429: {
      description: 'Too many requests',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
  },
});
