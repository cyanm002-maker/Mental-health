import type { NextFunction, Request, Response } from 'express';
import type { AnonSessionClaims } from '@campuscare/shared-contracts';
import { verifyAnonToken } from '../modules/sessions/session.service.js';

declare global {
  namespace Express {
    interface Request {
      anonSession?: AnonSessionClaims;
    }
  }
}

/**
 * Guards anonymous write routes using a short-lived HMAC-signed token.
 * No campus email, student ID, or raw IP is ever attached.
 */
export function requireAnonToken(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const authHeader = req.header('authorization');
  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length).trim()
    : req.header('x-anon-token');

  if (!token) {
    res.status(401).json({
      code: 'UNAUTHORIZED_ANON',
      message: 'An ephemeral anonymous session token is required.',
    });
    return;
  }

  const claims = verifyAnonToken(token);
  if (!claims) {
    res.status(401).json({
      code: 'UNAUTHORIZED_ANON',
      message: 'Anonymous session token is invalid or expired.',
    });
    return;
  }

  req.anonSession = claims;
  next();
}
