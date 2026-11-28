import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code: string = 'ERROR',
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

type ErrorBody = {
  error: { code: string; message: string; details?: unknown };
};

const body = (code: string, message: string, details?: unknown): ErrorBody => ({
  error: details === undefined ? { code, message } : { code, message, details },
});

const bodyParserErrorType = (err: unknown): string | undefined =>
  typeof err === 'object' && err !== null && 'type' in err && typeof err.type === 'string'
    ? err.type
    : undefined;

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json(body('NOT_FOUND', 'Route not found'));
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));

    res.status(400).json(body('VALIDATION_ERROR', 'Invalid request', details));

    return;
  }

  if (err instanceof HttpError) {
    res.status(err.status).json(body(err.code, err.message));
    return;
  }

  const parserType = bodyParserErrorType(err);
  if (parserType === 'entity.parse.failed') {
    res.status(400).json(body('INVALID_JSON', 'Malformed JSON body'));
    return;
  }
  if (parserType === 'entity.too.large') {
    res.status(413).json(body('PAYLOAD_TOO_LARGE', 'Request body is too large'));
    return;
  }

  // Невідома помилка: деталі лише в лог, клієнту загальна відповідь.
  console.error(err);
  res.status(500).json(body('INTERNAL', 'Internal server error'));
};
