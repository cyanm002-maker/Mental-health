# CampusCare — Student Mental Health & Academic–Social Balance Platform

> **Non-Clinical Disclaimer:** CampusCare is a peer-support, routine-awareness, and resource-routing platform. It does **not** provide clinical diagnosis, therapy, or emergency medical intervention.

## Support Hub (24/7)
- **Tele-MANAS (India National Tele-Mental Health Helpline):** Call **14416** or **1800-891-4416** (free, 24/7, multilingual).
- **Crisis Isolation Guarantee:** Crisis and helpline endpoints (`GET /api/crisis/resources`) operate independently of chat rooms and moderation queues so support links remain reachable even under queue backpressure.

## Privacy & Safety Guardrails
- **Zero-Login Anonymous Entry:** Students enter via QR routes (e.g., `/q/library`, `/q/canteen`) using short-lived HMAC-signed ephemeral tokens.
- **No PII or Raw-IP Storage:** Anonymous session tokens are never linked to campus emails, student IDs, or raw IP addresses.
- **No Raw Content in Logs:** Application logs record request IDs, status codes, and latency—never raw post bodies or distress keywords.
- **Local-First Personal Data:** Personal balance schedules, drafts, and effort recaps stay on-device via `localVault.ts` (IndexedDB/localStorage) and can be wiped from the Control Drawer.

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment:**
   ```bash
   cp .env.example .env
   ```
3. **Start PostgreSQL 17 and Redis:**
   ```bash
   docker compose -f infra/docker/docker-compose.yml up -d
   ```
4. **Run database migrations & seeds:**
   ```bash
   psql "$DATABASE_URL" -f infra/migrations/001_init.sql
   psql "$DATABASE_URL" -f infra/migrations/002_seed.sql
   psql "$DATABASE_URL" -f infra/migrations/003_auth.sql
   ```
5. **Run services (in separate terminals, or `npm run dev` for all three):**
   ```bash
   npm run dev:api
   npm run dev:worker
   npm run dev:web
   ```
6. **Verify API health & auth/testing guide:**
   ```bash
   curl http://localhost:4000/healthz
   ```
   - [docs/SUPABASE_AUTH.md](./docs/SUPABASE_AUTH.md) — Supabase Login & Signup setup (`.env.local` & Vercel keys)
   - [docs/AUTH_AND_TESTING.md](./docs/AUTH_AND_TESTING.md) — Split-identity design and end-to-end test checklist
