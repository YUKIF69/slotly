import { errorResponseSchema, registry } from '../../docs/openapi.js';
import {
  authResponseSchema,
  loginSchema,
  meResponseSchema,
  refreshResponseSchema,
  registerSchema,
} from './auth.schemas.js';

const refreshCookieHeader = {
  'Set-Cookie': {
    description: 'refresh_token, httpOnly cookie',
    schema: { type: 'string' as const },
  },
};

// POST /auth/register
registry.registerPath({
  method: 'post',
  path: '/auth/register',
  tags: ['Auth'],
  summary: 'Register a new user',
  request: {
    body: {
      content: {
        'application/json': {
          schema: registerSchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: 'User created',
      headers: refreshCookieHeader,
      content: {
        'application/json': {
          schema: authResponseSchema,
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
    409: {
      description: 'Email already registered',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
    429: {
      description: 'Too many attempts',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
  },
});

// POST /auth/login
registry.registerPath({
  method: 'post',
  path: '/auth/login',
  tags: ['Auth'],
  summary: 'Log in',
  request: {
    body: {
      content: {
        'application/json': {
          schema: loginSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Logged in',
      headers: refreshCookieHeader,
      content: {
        'application/json': {
          schema: authResponseSchema,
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
      description: 'Invalid email or password',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
    429: {
      description: 'Too many attempts',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
  },
});

// GET /auth/me
registry.registerPath({
  method: 'get',
  path: '/auth/me',
  tags: ['Auth'],
  summary: 'Get current user',
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: 'Current user',
      content: {
        'application/json': {
          schema: meResponseSchema,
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
  },
});

// POST /auth/refresh
registry.registerPath({
  method: 'post',
  path: '/auth/refresh',
  tags: ['Auth'],
  summary: 'Rotate the session',
  description: 'Reads the `refresh_token` cookie, issues a new token pair and rotates the cookie',
  responses: {
    200: {
      description: 'Session rotated',
      headers: refreshCookieHeader,
      content: {
        'application/json': {
          schema: refreshResponseSchema,
        },
      },
    },
    401: {
      description: 'Missing, invalid, expired or reused refresh token',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
  },
});

// POST /auth/logout
registry.registerPath({
  method: 'post',
  path: '/auth/logout',
  tags: ['Auth'],
  summary: 'Log out this device',
  description: 'Idempotent: always 204, even without a valid cookie',
  responses: {
    204: {
      description: 'Logged out',
    },
  },
});

// POST /auth/logout-all
registry.registerPath({
  method: 'post',
  path: '/auth/logout-all',
  tags: ['Auth'],
  summary: 'Log out all devices',
  description: 'Deletes every session of the current user',
  security: [{ bearerAuth: [] }],
  responses: {
    204: {
      description: 'All sessions deleted',
    },
    401: {
      description: 'Missing, invalid or expired access token',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
  },
});
