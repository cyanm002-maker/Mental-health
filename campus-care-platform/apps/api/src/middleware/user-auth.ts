import type { NextFunction, Request, Response } from 'express';
import {
  verifyAccessToken,
  type AccessTokenClaims,
} from '../modules/auth/auth.service.js';

declare global {
  namespace Express {
    interface Request {
      authUser?: AccessTokenClaims;
    }
  }
}

export function requireUserAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const authHeader = req.header('authorization');
  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length).trim()
    : undefined;

  if (!token) {
    res.status(401).json({
      code: 'UNAUTHORIZED_USER',
      message: 'Authentication required.',
    });
    return;
  }

  const claims = verifyAccessToken(token);
  if (!claims) {
    res.status(401).json({
      code: 'UNAUTHORIZED_USER',
      message: 'Access token is invalid or expired.',
    });
    return;
  }

  req.authUser = claims;
  next();
}
