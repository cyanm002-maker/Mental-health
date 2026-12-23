import type { NextFunction, Request, Response } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';

export function requireModAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const provided = req.header('x-mod-token') ?? '';
  const expected = env.MOD_AUTH_SECRET;

  const providedBuf = Buffer.from(provided);
  const expectedBuf = Buffer.from(expected);

  if (
    providedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(providedBuf, expectedBuf)
  ) {
    res.status(403).json({
      code: 'UNAUTHORIZED_MOD',
      message: 'Moderator authorization required.',
    });
    return;
  }

  next();
}
