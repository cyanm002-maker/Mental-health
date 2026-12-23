import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  WEB_ORIGIN: z.string().url().default('http://localhost:3000'),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgres://campuscare:campuscare_dev@localhost:5432/campuscare'),
  REDIS_URL: z.string().min(1).default('redis://localhost:6379'),
  ANON_TOKEN_SECRET: z
    .string()
    .min(16)
    .default('dev-only-anon-secret-change-in-production'),
  MOD_AUTH_SECRET: z
    .string()
    .min(16)
    .default('dev-only-mod-secret-change-in-production'),
});

export const env = EnvSchema.parse(process.env);

export const SAFETY_CONSTANTS = {
  JSON_BODY_LIMIT: '16kb',
  ANON_SESSION_TTL_SECONDS: 60 * 60 * 12, // 12 hours ephemeral token
  NON_CLINICAL_DISCLAIMER:
    'CampusCare is a peer-support and resource-routing platform, not a clinical diagnosis, therapy, or emergency service.',
} as const;
