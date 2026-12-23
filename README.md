# CampusCare — Student Mental Health & Academic–Social Balance Platform

A web-first student support platform grounded in Design Thinking research on hidden, cumulative academic strain and academic–social life balance. CampusCare helps students notice routine shifts early, take small low-friction steps, connect anonymously without fear of judgment, and reach real help—including India's free 24/7 **Tele-MANAS** helpline (**14416**).

> **Non-Clinical Disclaimer:** CampusCare supports routine awareness, peer connection, and resource routing. It does not diagnose medical conditions, provide therapy, or replace emergency mental health services.

---

## Core Capabilities

* **Zero-Login QR Anonymous Support:** Instant browser entry from campus QR routes (such as `/q/library` or `/q/canteen`) into themed topic rooms and temporary **Mood Buddy** chats with no accounts, names, or profile photos.
* **Failure Story Wall:** Moderated, anonymous posts sharing exam setbacks, interview rejections, and practical recovery steps.
* **Persistent Support Hub:** Always-accessible links to campus counsellors and **Tele-MANAS (14416)**, isolated from community chat queues so crisis access stays available.
* **Control & Transparency Drawer:** One-tap toggles to pause prompts, clear local state, and inspect what stays on-device versus on the server.
* **Balance & Effort Tools:** Client-side "Hard Stop" schedules, energy-cost blueprints, and effort-over-outcome weekly recaps to counter burnout and productivity guilt.

---

## Architecture & Tech Stack

* **Frontend:** React / Next.js (App Router) + TypeScript
* **Backend:** Node.js + Express 5 modular monolith (avoids early microservices overhead while isolating domain trust boundaries)
* **Async Safety Layer:** Background moderation worker and Redis queue for pre-publish checks, retries, and dead-letter handling
* **Client Privacy Layer:** `localStorage` / IndexedDB (`localVault.ts`) for private drafts, "Hard Stop" blueprints, and user control toggles

### Monorepo Layout

```text
campus-care-platform/
├── apps/
│   ├── web/                    # QR landing routes, rooms, stories, balance planner, mod UI
│   └── api/                    # Express 5 modular monolith
│       └── src/
│           ├── config/
│           ├── middleware/
│           ├── db/
│           ├── queues/
│           ├── modules/
│           │   ├── sessions/
│           │   ├── rooms/
│           │   ├── stories/
│           │   ├── moderation/
│           │   ├── crisis/
│           │   └── directory/
│           ├── sockets/
│           ├── app.ts
│           └── server.ts
├── workers/
│   └── moderation-worker/      # Async safety classifier, retries, dead-letter handling
├── packages/
│   └── shared-contracts/       # Zod schemas, error codes, moderation enums, types
├── infra/
│   ├── docker/
│   └── migrations/
├── docs/                       # Architecture, privacy threat model, crisis SOP
├── .env.example
├── package.json
└── tsconfig.base.json
```

See [campus-care-platform/README.md](./campus-care-platform/README.md) for local setup and run instructions.
