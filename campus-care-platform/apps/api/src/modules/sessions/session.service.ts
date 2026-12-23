import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import {
  AnonSessionClaimsSchema,
  type AnonSessionClaims,
} from '@campuscare/shared-contracts';
import { env, SAFETY_CONSTANTS } from '../../config/env.js';

function signPayload(encodedPayload: string): string {
  return createHmac('sha256', env.ANON_TOKEN_SECRET)
    .update(encodedPayload)
    .digest('base64url');
}

export function issueAnonToken(entrySlug?: string): {
  token: string;
  expiresAt: string;
} {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + SAFETY_CONSTANTS.ANON_SESSION_TTL_SECONDS;

  const claims: AnonSessionClaims = {
    sid: randomUUID(),
    entrySlug,
    iat: nowSec,
    exp: expSec,
  };

  const encoded = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const signature = signPayload(encoded);

  return {
    token: `${encoded}.${signature}`,
    expiresAt: new Date(expSec * 1000).toISOString(),
  };
}

export function verifyAnonToken(token: string): AnonSessionClaims | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = signPayload(encoded);
  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);

  if (
    providedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const raw = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    const parsed = AnonSessionClaimsSchema.safeParse(raw);
    if (!parsed.success) return null;
    if (parsed.data.exp <= Math.floor(Date.now() / 1000)) return null;
    return parsed.data;
  } catch {
    return null;
  }
}
