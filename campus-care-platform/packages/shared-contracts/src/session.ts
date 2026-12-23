import { z } from 'zod';

/**
 * Ephemeral anonymous session payload.
 * Privacy rule: NEVER include campus email, student ID, or raw IP.
 */
export const AnonSessionClaimsSchema = z.object({
  sid: z.string().uuid(),
  entrySlug: z.string().min(1).max(64).optional(),
  iat: z.number().int().nonnegative(),
  exp: z.number().int().positive(),
});
export type AnonSessionClaims = z.infer<typeof AnonSessionClaimsSchema>;

export const IssueSessionRequestSchema = z.object({
  entrySlug: z.string().min(1).max(64).optional(),
});
export type IssueSessionRequest = z.infer<typeof IssueSessionRequestSchema>;

export const IssueSessionResponseSchema = z.object({
  token: z.string().min(1),
  expiresAt: z.string().datetime(),
});
export type IssueSessionResponse = z.infer<typeof IssueSessionResponseSchema>;
