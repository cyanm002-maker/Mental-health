# Privacy & Anonymity Threat Model

## Core Principles
1. **Zero-Login Entry:** Students scan a physical campus QR code (`/q/library`, `/q/canteen`, etc.) and receive an ephemeral HMAC-signed session token (`sessions` module).
2. **No Identity Linkability:**
   - Anonymous tokens contain only an opaque random `sessionId` and expiry.
   - Tokens are **never** linked to campus emails, student IDs, device fingerprints, or raw IP addresses.
   - Rate limiting uses a daily-rotated salted hash or in-memory/Redis bucket keyed without storing raw IPs.
3. **Log Hygiene:**
   - Structured logs include `requestId`, `method`, `path`, `statusCode`, and `durationMs`.
   - Raw request bodies, message text, story drafts, and distress keywords are **never** written to application logs.
4. **On-Device Personal Vault:**
   - Balance schedules ("Hard Stop"), energy blueprints, and private drafts are stored exclusively on-device (`apps/web/src/lib/localVault.ts`).
   - Users can wipe all local state at any time from `ControlDrawer`.
