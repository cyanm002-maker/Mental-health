# CampusCare Architecture

## Overview
CampusCare uses a **Node.js + Express 5 modular monolith** (`apps/api`) paired with a **Next.js App Router frontend** (`apps/web`), a **background moderation worker** (`workers/moderation-worker`), and a **shared Zod contracts package** (`packages/shared-contracts`).

## Why a Modular Monolith?
- **Low operational overhead:** Single API deployment with strict module boundaries (`sessions`, `rooms`, `stories`, `moderation`, `crisis`, `directory`).
- **Clear extraction path:** Each module owns its routes, services, and DB queries. If `rooms` realtime or `moderation` ever needs independent scaling, it can be extracted without rewriting contracts.

## Key Architectural Decisions
1. **Crisis Route Independence:** `modules/crisis` reads directly from `crisis_resources` (or static fallback) and never depends on Redis queues or moderation worker health.
2. **Async Safety Pipeline:** User-submitted stories and flagged room messages are enqueued via `queues/` to `workers/moderation-worker`, which handles retries and dead-lettering without blocking HTTP request threads.
3. **Shared Contracts (`@campuscare/shared-contracts`):** All Zod schemas, error codes, and moderation enums live in one package so frontend, API, and worker cannot drift.
