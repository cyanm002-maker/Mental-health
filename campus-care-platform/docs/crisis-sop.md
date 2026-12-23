# Crisis Routing & Moderation SOP

## Non-Clinical Boundary
CampusCare is a peer-support and resource-routing tool. It does not diagnose, treat, or replace professional mental health care or emergency services.

## Always-Available Support Hub
- **Tele-MANAS (India):** `14416` / `1800-891-4416` (24/7, free, multilingual).
- **Campus Counselling Directory:** Published via `GET /api/crisis/resources` and `GET /api/directory/counselling` and rendered persistently in `SupportHubBar`.

## Moderation & Escalation Flow
1. **Pre-Publish & Async Review:** Stories enter `pending` status until reviewed; room messages can be reported by any participant.
2. **Worker Pipeline:** `workers/moderation-worker` classifies queued items, retries transient failures, and moves exhausted jobs to a dead-letter queue (`moderation:dlq`).
3. **Human-in-the-Loop:** Moderators review flagged items in `/mod` (protected by `mod-auth` middleware). Every action is recorded in `moderation_audit_logs` without storing user PII.
4. **Distress Signal Handling:** When distress indicators are detected, the UI surfaces `SupportHubBar` / Tele-MANAS `14416` immediately without blocking access or logging raw distress text.
