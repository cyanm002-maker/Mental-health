-- CampusCare Auth & User-Chosen Visibility Schema (PostgreSQL 17)
-- Privacy invariant:
--   Do NOT add foreign keys from room_messages or stories to users.id.
--   Anonymous posts remain strictly decoupled from user accounts.

CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name  TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 2 AND 80),
  role          TEXT NOT NULL CHECK (role IN ('student_opt_in', 'moderator', 'counsellor')),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_sessions (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token_hash TEXT NOT NULL UNIQUE,
  expires_at         TIMESTAMPTZ NOT NULL,
  revoked_at         TIMESTAMPTZ,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id
  ON user_sessions (user_id);

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id            UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  default_visibility TEXT NOT NULL DEFAULT 'anonymous' CHECK (default_visibility IN ('anonymous', 'visible')),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
