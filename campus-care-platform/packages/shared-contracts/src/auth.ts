import { z } from 'zod';
import { UserRoleEnum, VisibilityModeEnum } from './enums.js';

export const LoginRequestSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
  preferredVisibility: VisibilityModeEnum.optional(),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const AuthUserSummarySchema = z.object({
  id: z.string().uuid(),
  displayName: z.string().min(1).max(80),
  role: UserRoleEnum,
  defaultVisibility: VisibilityModeEnum,
});
export type AuthUserSummary = z.infer<typeof AuthUserSummarySchema>;

export const LoginResponseSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresAt: z.string().datetime(),
  user: AuthUserSummarySchema,
});
export type LoginResponse = z.infer<typeof LoginResponseSchema>;

export const RefreshRequestSchema = z.object({
  refreshToken: z.string().min(1),
});
export type RefreshRequest = z.infer<typeof RefreshRequestSchema>;

export const RefreshResponseSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresAt: z.string().datetime(),
});
export type RefreshResponse = z.infer<typeof RefreshResponseSchema>;

export const LogoutRequestSchema = z.object({
  refreshToken: z.string().min(1),
});
export type LogoutRequest = z.infer<typeof LogoutRequestSchema>;

export const PersonaRequestSchema = z.object({
  visibility: VisibilityModeEnum,
  persistDefault: z.boolean().optional(),
});
export type PersonaRequest = z.infer<typeof PersonaRequestSchema>;

/**
 * Split-identity persona response:
 * - 'anonymous' returns a rotated non-PII anonSessionHash + ephemeral anonToken
 *   that is NEVER linked back to users.id.
 * - 'visible' returns a scoped visible persona for opt-in/staff contexts.
 */
export const PersonaResponseSchema = z.discriminatedUnion('visibility', [
  z.object({
    visibility: z.literal('anonymous'),
    anonSessionHash: z.string().min(16),
    anonToken: z.string().min(1),
    expiresAt: z.string().datetime(),
  }),
  z.object({
    visibility: z.literal('visible'),
    displayName: z.string().min(1),
    role: UserRoleEnum,
  }),
]);
export type PersonaResponse = z.infer<typeof PersonaResponseSchema>;
