# Authentication, Split-Identity Visibility & Testing Guide

## 1. How Split-Identity Works (`anonymous` vs. `visible`)

CampusCare separates **account identity** (`users`, `user_sessions`, `user_preferences`) from **anonymous peer participation** (`room_messages`, `stories`):

- **Zero-Login Entry Always Works:** Students can scan a QR route (`/q/library`), call `POST /api/sessions/anon`, view `/api/crisis/resources` (Tele-MANAS `14416`), and read/post in anonymous rooms without ever creating an account.
- **No Foreign Keys from Anonymous Content to `users.id`:** `003_auth.sql` intentionally omits any foreign key from `room_messages` or `stories` to `users.id`.
- **Persona Minting (`POST /api/auth/persona`):**
  - When `visibility` is `"anonymous"`, the API generates a fresh random `anonSessionHash` (SHA-256 of a new UUID + random bytes—never derived from `userId` or `email`) and an ephemeral HMAC-signed `anonToken`.
  - When `visibility` is `"visible"`, the API returns the user's opt-in `displayName` and `role` (`student_opt_in`, `moderator`, or `counsellor`).
- **Log Hygiene:** Passwords, tokens, raw IPs, post bodies, and distress keywords are never written to application logs.

---

## 2. Setup & Startup Commands

From `campus-care-platform/`:

```powershell
# 1. Install dependencies & configure env
npm install
Copy-Item .env.example .env

# 2. Start PostgreSQL 17 and Redis 7
docker compose -f infra/docker/docker-compose.yml up -d --wait

# 3. Apply migrations & seeds
Get-Content infra/migrations/001_init.sql | docker exec -i campuscare-postgres psql -U campuscare -d campuscare
Get-Content infra/migrations/002_seed.sql | docker exec -i campuscare-postgres psql -U campuscare -d campuscare
Get-Content infra/migrations/003_auth.sql | docker exec -i campuscare-postgres psql -U campuscare -d campuscare

# 4. Typecheck & build
npm run typecheck
npm run build

# 5. Start API, worker, and web
npm run dev
```

---

## 3. End-to-End Test Cases

### A. Health & Crisis Route Independence (Zero Login)
```powershell
curl.exe http://localhost:4000/healthz
curl.exe http://localhost:4000/api/crisis/resources
```
**Expected:** `200 OK` with `status: "ok"` on `/healthz`, and Tele-MANAS `14416` + non-clinical disclaimer on `/api/crisis/resources`.

### B. Zero-Login Anonymous Session & QR Entry
```powershell
curl.exe -X POST http://localhost:4000/api/sessions/anon -H "Content-Type: application/json" -d "{\"entrySlug\":\"library\"}"
```
**Expected:** `201 Created` with `{ "token": "...", "expiresAt": "..." }`.
In an **incognito browser window**, open `http://localhost:3000/q/library`—you should enter with zero login and see `SupportHubBar` (`14416`).

### C. Login, Refresh, Persona Switch, and Logout
1. Seed a test user (example with `scrypt` hash or via a quick Node script using `hashPassword` from `apps/api/src/modules/auth/auth.service.ts`), then:
```powershell
# Login
$login = Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/auth/login -ContentType "application/json" -Body '{"email":"student@campus.edu","password":"Password123!","preferredVisibility":"anonymous"}'
$authHeaders = @{ Authorization = "Bearer $($login.accessToken)" }

# Mint anonymous persona (unlinked anonSessionHash + anonToken)
Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/auth/persona -Headers $authHeaders -ContentType "application/json" -Body '{"visibility":"anonymous"}'

# Mint visible persona
Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/auth/persona -Headers $authHeaders -ContentType "application/json" -Body '{"visibility":"visible","persistDefault":true}'

# Refresh token rotation
$refreshed = Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/auth/refresh -ContentType "application/json" -Body "{`"refreshToken`":`"$($login.refreshToken)`"}"

# Logout (revokes refresh token)
Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/auth/logout -ContentType "application/json" -Body "{`"refreshToken`":`"$($refreshed.refreshToken)`"}"
```
**Expected:** Subsequent `POST /api/auth/refresh` with the logged-out token returns `401 UNAUTHORIZED_USER`.

### D. Browser Visibility Switch & Clear Local State
1. Open `http://localhost:3000/login` — verify privacy disclosure, visibility radio buttons, and **Continue anonymously** link.
2. Open **Control & Privacy Drawer** at the bottom of any page, switch between **Use Anonymous Mode** and **Use Visible Mode**, then click **Clear All Local State** and confirm `localStorage` keys under `campuscare:vault:` are removed.
