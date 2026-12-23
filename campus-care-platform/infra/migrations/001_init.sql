-- CampusCare Initial Schema (PostgreSQL 17)
-- Privacy invariant: no campus emails, student IDs, or raw IP addresses are stored.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- QR-accessible anonymous topic rooms
CREATE TABLE IF NOT EXISTS rooms (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT NOT NULL UNIQUE,
  title       TEXT NOT NULL,
  description TEXT NOT NULL,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ephemeral room messages keyed only by opaque anonymous session_id
CREATE TABLE IF NOT EXISTS room_messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id     UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  session_id  UUID NOT NULL,
  body        TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  status      TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden', 'removed')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_room_messages_room_created
  ON room_messages (room_id, created_at DESC);

-- Moderated Failure Story Wall
CREATE TABLE IF NOT EXISTS stories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID NOT NULL,
  category    TEXT NOT NULL CHECK (category IN ('exams', 'placements', 'burnout', 'social', 'other')),
  title       TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 140),
  body        TEXT NOT NULL CHECK (char_length(body) BETWEEN 10 AND 3000),
  takeaway    TEXT CHECK (takeaway IS NULL OR char_length(takeaway) <= 500),
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'escalated')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_stories_status_created
  ON stories (status, created_at DESC);

-- User-submitted moderation reports
CREATE TABLE IF NOT EXISTS moderation_reports (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type   TEXT NOT NULL CHECK (target_type IN ('room_message', 'story')),
  target_id     UUID NOT NULL,
  reason        TEXT NOT NULL CHECK (reason IN ('harassment', 'self_harm_distress', 'spam', 'pii_exposure', 'other')),
  reporter_sid  UUID NOT NULL,
  status        TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at   TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_moderation_reports_status
  ON moderation_reports (status, created_at ASC);

-- Crisis helplines & campus counselling directory (independent of chat/moderation queues)
CREATE TABLE IF NOT EXISTS crisis_resources (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  phone       TEXT NOT NULL,
  hours       TEXT NOT NULL,
  scope       TEXT NOT NULL CHECK (scope IN ('national', 'campus', 'emergency')),
  description TEXT NOT NULL,
  priority    INTEGER NOT NULL DEFAULT 100,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Moderator audit trail (stores moderator role label, never student PII)
CREATE TABLE IF NOT EXISTS moderation_audit_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_role  TEXT NOT NULL,
  action      TEXT NOT NULL CHECK (action IN ('approve', 'reject', 'hide', 'remove', 'escalate', 'dismiss')),
  target_type TEXT NOT NULL CHECK (target_type IN ('room_message', 'story', 'report')),
  target_id   UUID NOT NULL,
  note        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
