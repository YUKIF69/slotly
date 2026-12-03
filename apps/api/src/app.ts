import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { healthRouter } from './modules/health/health.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { servicesRouter } from './modules/services/services.routes.js';
import { workingHoursRouter } from './modules/working-hours/working-hours.routes.js';
import { timeOffRouter } from './modules/time-off/time-off.routes.js';
import { availabilityRouter } from './modules/availability/availability.routes.js';
import { buildOpenApiDocument } from './docs/openapi.js';
import swaggerUi from 'swagger-ui-express';
import './modules/auth/auth.docs.js';
import './modules/services/services.docs.js';
import './modules/working-hours/working-hours.docs.js';
import './modules/time-off/time-off.docs.js';
import './modules/availability/availability.docs.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.use('/api/v1', healthRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/services', availabilityRouter);
  app.use('/api/v1/services', servicesRouter);
  app.use('/api/v1/working-hours', workingHoursRouter);
  app.use('/api/v1/time-off', timeOffRouter);

  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(buildOpenApiDocument()));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
