import { registry, errorResponseSchema } from '../../docs/openapi.js';
import {
  createServiceSchema,
  createServiceResponseSchema,
  listServicesResponseSchema,
  serviceIdParamsSchema,
  updateServiceSchema,
  listPublicServicesResponseSchema,
  listServicesQuerySchema,
} from './services.schemas.js';

registry.registerPath({
  method: 'post',
  path: '/services',
  tags: ['Services'],
  summary: 'Create a service',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: createServiceSchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: 'Service created successfully',
      content: {
        'application/json': {
          schema: createServiceResponseSchema,
        },
      },
    },
    400: {
      description: 'Validation error',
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
      description: 'Only providers can manage services',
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
  path: '/services/mine',
  tags: ['Services'],
  summary: 'List own services',
  description:
    'Returns all services belonging to the authenticated provider, including inactive services (isActive: false).',
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: 'Services retrieved successfully',
      content: {
        'application/json': {
          schema: listServicesResponseSchema,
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
      description: 'Only providers can manage services',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
  },
});

registry.registerPath({
  method: 'patch',
  path: '/services/{id}',
  tags: ['Services'],
  summary: 'Update or deactivate a service',
  description:
    'Partial update: send only the fields to change. At least one field is required. To deactivate a service send `isActive: false`.',
  security: [{ bearerAuth: [] }],
  request: {
    params: serviceIdParamsSchema,
    body: {
      content: {
        'application/json': {
          schema: updateServiceSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Service updated',
      content: {
        'application/json': {
          schema: createServiceResponseSchema,
        },
      },
    },
    400: {
      description: 'Validation error or empty body',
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
      description: 'Only providers can manage services',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
    404: {
      description: 'Service not found or belongs to another provider',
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
  path: '/services',
  tags: ['Services'],
  summary: 'List active services (public)',
  description:
    "No authentication required. Returns only active services, newest first, with a short provider profile. Use `providerId` to show one provider's services.",
  request: {
    query: listServicesQuerySchema,
  },
  responses: {
    200: {
      description: 'Page of services',
      content: {
        'application/json': {
          schema: listPublicServicesResponseSchema,
        },
      },
    },
    400: {
      description: 'Invalid query parameters',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
  },
});
