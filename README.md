# CampusCare — Student Mental Health & Balance Platform

A web-first student support platform grounded in Design Thinking research on hidden, cumulative academic strain and academic–social life balance. It prioritizes zero-login anonymous entry, client-side privacy for personal routines, human-in-the-loop moderation, and fast access to real support (including India's free 24/7 **Tele-MANAS** helpline on **14416**).

> **Disclaimer:** This platform is designed for peer support, routine awareness, and resource routing—not clinical diagnosis, therapy, or emergency replacement.

## Core Features
- **Zero-Login QR Anonymous Support:** Instant browser-based topic rooms (e.g., `/q/library`, `/q/canteen`) and temporary **Mood Buddy** matching with no accounts, names, or profile photos.
- **Failure Story Wall:** Moderated, anonymous posts about exam setbacks, rejections, and recovery steps.
- **Support Hub Bar:** Persistent access to campus counsellors and **Tele-MANAS (14416)**, kept independent of chat/moderation queues.
- **Control & Transparency Drawer:** Lets users pause prompts, clear local state, and inspect what stays on-device vs. on the server.
- **Balance & Routine Tools:** Client-side "Hard Stop" schedules, energy blueprints, and effort-over-outcome recaps.

## Architecture (Modular Monolith)
Rather than splitting into microservices early, the backend uses a **Node.js + Express 5 modular monolith** paired with an optional background **moderation worker** for async safety checks:

```text
campus-care-platform/
├── apps/
│   ├── web/                    # Frontend (QR routes, rooms, stories, balance, mod UI)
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
│   └── moderation-worker/      # Queue consumer, retries, dead-letter handling
├── packages/
│   └── shared-contracts/       # Zod schemas, types, moderation enums
├── infra/
│   ├── docker/
│   └── migrations/
├── docs/                       # Architecture, privacy threat model, crisis SOP
├── .env.example
├── package.json
└── tsconfig.base.json
```

See [campus-care-platform/README.md](./campus-care-platform/README.md) for local setup and run instructions.
