import { errorResponseSchema, registry } from '../../docs/openapi.js';
import {
  createTimeOffSchema,
  timeOffIdParamsSchema,
  timeOffResponseSchema,
  listTimeOffResponseSchema,
} from './time-off.schemas.js';

const tags = ['Time off'];
const security = [{ bearerAuth: [] }];

registry.registerPath({
  method: 'post',
  path: '/time-off',
  tags,
  security,
  summary: 'Create a time off',
  description:
    "Times are interpreted in the provider's time zone and stored in UTC. DATE_RANGE includes the end date (up to 366 days). A time off entirely in the past is rejected.",
  request: {
    body: {
      content: {
        'application/json': {
          schema: createTimeOffSchema,
          examples: {
            timed: {
              summary: 'Timed time off',
              value: {
                type: 'TIMED',
                date: '2027-01-20',
                startTime: '10:00',
                endTime: '12:00',
                reason: 'Dentist',
              },
            },
            allDay: {
              summary: 'All-day time off',
              value: {
                type: 'ALL_DAY',
                date: '2027-01-21',
              },
            },
            range: {
              summary: 'Date range time off',
              value: {
                type: 'DATE_RANGE',
                startDate: '2027-02-01',
                endDate: '2027-02-03',
              },
            },
          },
        },
      },
    },
  },
  responses: {
    201: {
      description: 'Time off created',
      content: {
        'application/json': {
          schema: timeOffResponseSchema,
        },
      },
    },
    400: {
      description: 'Validation error, TIME_OFF_IN_PAST or INVALID_TIME_RANGE',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
    401: {
      description: 'Unauthorized',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
    403: {
      description: 'Forbidden',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
    409: {
      description: 'Overlaps with an existing time off (TIME_OFF_OVERLAP)',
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
  path: '/time-off',
  tags,
  security,
  summary: 'List upcoming time off',
  description: 'Own current and upcoming time off, earliest first. Finished ones are not returned.',
  responses: {
    200: {
      description: 'Time off list',
      content: {
        'application/json': {
          schema: listTimeOffResponseSchema,
        },
      },
    },
    401: {
      description: 'Unauthorized',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
    403: {
      description: 'Forbidden',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/time-off/{id}',
  tags,
  security,
  summary: 'Delete a time off',
  request: {
    params: timeOffIdParamsSchema,
  },
  responses: {
    204: {
      description: 'Time off deleted',
    },
    400: {
      description: 'Invalid id',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
    401: {
      description: 'Unauthorized',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
    403: {
      description: 'Forbidden',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
    404: {
      description: 'Not found or belongs to another provider',
      content: {
        'application/json': {
          schema: errorResponseSchema,
        },
      },
    },
  },
});
