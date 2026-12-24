import type { NextFunction, Request, Response } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';
import { verifyAccessToken } from '../modules/auth/auth.service.js';

export function requireModAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  // Option 1: Moderator Bearer access token (role === 'moderator')
  const authHeader = req.header('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    const claims = verifyAccessToken(token);
    if (claims && claims.role === 'moderator') {
      req.authUser = claims;
      next();
      return;
    }
  }

  // Option 2: Dedicated moderator secret header
  const provided = req.header('x-mod-token') ?? '';
  const expected = env.MOD_AUTH_SECRET;

  const providedBuf = Buffer.from(provided);
  const expectedBuf = Buffer.from(expected);

  if (
    providedBuf.length === expectedBuf.length &&
    timingSafeEqual(providedBuf, expectedBuf)
  ) {
    next();
    return;
  }

  res.status(403).json({
    code: 'UNAUTHORIZED_MOD',
    message: 'Moderator authorization required.',
  });
}
