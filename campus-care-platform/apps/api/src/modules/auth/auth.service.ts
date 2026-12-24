import {
  createHash,
  createHmac,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import type {
  AuthUserSummary,
  LoginResponse,
  PersonaResponse,
  RefreshResponse,
  UserRole,
  VisibilityMode,
} from '@campuscare/shared-contracts';
import { env, SAFETY_CONSTANTS } from '../../config/env.js';
import { pool } from '../../db/pool.js';
import { issueAnonToken } from '../sessions/session.service.js';

export interface AccessTokenClaims {
  sub: string;
  role: UserRole;
  iat: number;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;

  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;

  return timingSafeEqual(keyBuf, derivedBuf);
}

function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function signAccessToken(userId: string, role: UserRole): {
  accessToken: string;
  expiresAt: string;
} {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + SAFETY_CONSTANTS.ACCESS_TOKEN_TTL_SECONDS;
  const claims: AccessTokenClaims = {
    sub: userId,
    role,
    iat: nowSec,
    exp: expSec,
  };

  const encoded = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const sig = createHmac('sha256', env.AUTH_TOKEN_SECRET)
    .update(encoded)
    .digest('base64url');

  return {
    accessToken: `${encoded}.${sig}`,
    expiresAt: new Date(expSec * 1000).toISOString(),
  };
}

export function verifyAccessToken(token: string): AccessTokenClaims | null {
  const [encoded, providedSig] = token.split('.');
  if (!encoded || !providedSig) return null;

  const expectedSig = createHmac('sha256', env.AUTH_TOKEN_SECRET)
    .update(encoded)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    providedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const claims = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as AccessTokenClaims;
    if (!claims.sub || !claims.role || !claims.exp) return null;
    if (claims.exp <= Math.floor(Date.now() / 1000)) return null;
    return claims;
  } catch {
    return null;
  }
}

export async function loginUser(
  email: string,
  password: string,
  preferredVisibility?: VisibilityMode,
): Promise<LoginResponse | null> {
  const userRes = await pool.query<{
    id: string;
    password_hash: string;
    display_name: string;
    role: UserRole;
    is_active: boolean;
  }>(
    `SELECT id, password_hash, display_name, role, is_active
     FROM users
     WHERE lower(email) = lower($1)`,
    [email],
  );

  const row = userRes.rows[0];
  if (!row || !row.is_active || !verifyPassword(password, row.password_hash)) {
    return null;
  }

  if (preferredVisibility) {
    await pool.query(
      `INSERT INTO user_preferences (user_id, default_visibility, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (user_id) DO UPDATE
       SET default_visibility = EXCLUDED.default_visibility, updated_at = NOW()`,
      [row.id, preferredVisibility],
    );
  }

  const prefRes = await pool.query<{ default_visibility: VisibilityMode }>(
    `SELECT default_visibility FROM user_preferences WHERE user_id = $1`,
    [row.id],
  );
  const defaultVisibility: VisibilityMode =
    prefRes.rows[0]?.default_visibility ?? preferredVisibility ?? 'anonymous';

  const refreshToken = randomBytes(48).toString('base64url');
  const refreshExpiresAt = new Date(
    Date.now() + SAFETY_CONSTANTS.REFRESH_TOKEN_TTL_SECONDS * 1000,
  );

  await pool.query(
    `INSERT INTO user_sessions (user_id, refresh_token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [row.id, hashRefreshToken(refreshToken), refreshExpiresAt.toISOString()],
  );

  const { accessToken, expiresAt } = signAccessToken(row.id, row.role);
  const user: AuthUserSummary = {
    id: row.id,
    displayName: row.display_name,
    role: row.role,
    defaultVisibility,
  };

  return { accessToken, refreshToken, expiresAt, user };
}

export async function refreshUserSession(
  refreshToken: string,
): Promise<RefreshResponse | null> {
  const tokenHash = hashRefreshToken(refreshToken);

  const sessionRes = await pool.query<{
    id: string;
    user_id: string;
    role: UserRole;
    is_active: boolean;
  }>(
    `SELECT s.id, s.user_id, u.role, u.is_active
     FROM user_sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.refresh_token_hash = $1
       AND s.revoked_at IS NULL
       AND s.expires_at > NOW()`,
    [tokenHash],
  );

  const row = sessionRes.rows[0];
  if (!row || !row.is_active) return null;

  // Rotate refresh token
  await pool.query(
    `UPDATE user_sessions SET revoked_at = NOW() WHERE id = $1`,
    [row.id],
  );

  const nextRefreshToken = randomBytes(48).toString('base64url');
  const nextExpiresAt = new Date(
    Date.now() + SAFETY_CONSTANTS.REFRESH_TOKEN_TTL_SECONDS * 1000,
  );

  await pool.query(
    `INSERT INTO user_sessions (user_id, refresh_token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [row.user_id, hashRefreshToken(nextRefreshToken), nextExpiresAt.toISOString()],
  );

  const { accessToken, expiresAt } = signAccessToken(row.user_id, row.role);
  return { accessToken, refreshToken: nextRefreshToken, expiresAt };
}

export async function logoutUserSession(refreshToken: string): Promise<void> {
  await pool.query(
    `UPDATE user_sessions
     SET revoked_at = NOW()
     WHERE refresh_token_hash = $1 AND revoked_at IS NULL`,
    [hashRefreshToken(refreshToken)],
  );
}

/**
 * Mints either:
 * - An unlinked, rotated non-PII anonymous persona (never tied to users.id), OR
 * - A scoped visible persona for opt-in / staff workflows.
 */
export async function mintUserPersona(
  userId: string,
  visibility: VisibilityMode,
  persistDefault = false,
): Promise<PersonaResponse | null> {
  if (persistDefault) {
    await pool.query(
      `INSERT INTO user_preferences (user_id, default_visibility, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (user_id) DO UPDATE
       SET default_visibility = EXCLUDED.default_visibility, updated_at = NOW()`,
      [userId, visibility],
    );
  }

  if (visibility === 'anonymous') {
    const anon = issueAnonToken();
    // Purely random non-PII hash; never derived from userId or email
    const anonSessionHash = createHash('sha256')
      .update(randomUUID())
      .update(randomBytes(16))
      .digest('hex');

    return {
      visibility: 'anonymous',
      anonSessionHash,
      anonToken: anon.token,
      expiresAt: anon.expiresAt,
    };
  }

  const userRes = await pool.query<{
    display_name: string;
    role: UserRole;
    is_active: boolean;
  }>(
    `SELECT display_name, role, is_active FROM users WHERE id = $1`,
    [userId],
  );

  const user = userRes.rows[0];
  if (!user || !user.is_active) return null;

  return {
    visibility: 'visible',
    displayName: user.display_name,
    role: user.role,
  };
}
