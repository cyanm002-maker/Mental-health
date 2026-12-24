import { Router } from 'express';
import {
  LoginRequestSchema,
  LogoutRequestSchema,
  PersonaRequestSchema,
  RefreshRequestSchema,
} from '@campuscare/shared-contracts';
import { requireUserAuth } from '../../middleware/user-auth.js';
import {
  loginUser,
  logoutUserSession,
  mintUserPersona,
  refreshUserSession,
} from './auth.service.js';

export const authRouter = Router();

authRouter.post('/login', async (req, res, next) => {
  try {
    const { email, password, preferredVisibility } = LoginRequestSchema.parse(
      req.body,
    );
    const result = await loginUser(email, password, preferredVisibility);
    if (!result) {
      res.status(401).json({
        code: 'UNAUTHORIZED_USER',
        message: 'Invalid email or password.',
      });
      return;
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = RefreshRequestSchema.parse(req.body);
    const result = await refreshUserSession(refreshToken);
    if (!result) {
      res.status(401).json({
        code: 'UNAUTHORIZED_USER',
        message: 'Refresh token is invalid, expired, or revoked.',
      });
      return;
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', async (req, res, next) => {
  try {
    const { refreshToken } = LogoutRequestSchema.parse(req.body);
    await logoutUserSession(refreshToken);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

authRouter.post('/persona', requireUserAuth, async (req, res, next) => {
  try {
    const { visibility, persistDefault } = PersonaRequestSchema.parse(req.body);
    const persona = await mintUserPersona(
      req.authUser!.sub,
      visibility,
      persistDefault,
    );

    if (!persona) {
      res.status(401).json({
        code: 'UNAUTHORIZED_USER',
        message: 'User account is inactive or unavailable.',
      });
      return;
    }

    res.json(persona);
  } catch (err) {
    next(err);
  }
});
