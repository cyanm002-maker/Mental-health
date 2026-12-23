import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Request payload failed validation.',
      issues: err.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      })),
    });
    return;
  }

  const requestId = res.locals.requestId as string | undefined;
  console.error(
    JSON.stringify({
      event: 'unhandled_error',
      requestId,
      name: err instanceof Error ? err.name : 'UnknownError',
    }),
  );

  res.status(500).json({
    code: 'INTERNAL_ERROR',
    message:
      env.NODE_ENV === 'production'
        ? 'An unexpected error occurred.'
        : err instanceof Error
          ? err.message
          : 'Unknown error',
  });
}
