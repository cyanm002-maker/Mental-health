import "server-only";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from "@/db";
import { accounts, anonSessions, messages, reports, roleSessions, stories } from "@/db/schema";
import { DEMO_ACCOUNTS, type Role } from "./content";
import { SEED_MESSAGES, SEED_STORIES } from "./seed";

export const ROOM_COOLDOWN = 15;
export const STORY_COOLDOWN = 60;

export const sha = (v: string) => createHash("sha256").update(v).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");

const hashCode = (code: string, salt = randomBytes(16).toString("hex")) =>
  `${salt}:${scryptSync(code, salt, 32).toString("hex")}`;
export function verifyCode(code: string, stored: string) {
  const [salt, hex] = stored.split(":");
  return timingSafeEqual(scryptSync(code, salt, 32), Buffer.from(hex, "hex"));
}

const bearer = (req: Request) => req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];

export async function getAnon(req: Request) {
  const token = bearer(req);
  if (!token) return null;
  await ensureSeed();
  const [row] = await db
    .select()
    .from(anonSessions)
    .where(and(eq(anonSessions.tokenHash, sha(token)), gt(anonSessions.expiresAt, new Date())));
  return row ?? null;
}

export async function getStaff(req: Request) {
  const token = bearer(req);
  if (!token) return null;
  await ensureSeed();
  const [row] = await db
    .select({ accountId: accounts.id, role: accounts.role, loginId: accounts.loginId })
    .from(roleSessions)
    .innerJoin(accounts, eq(accounts.id, roleSessions.accountId))
    .where(and(eq(roleSessions.tokenHash, sha(token)), gt(roleSessions.expiresAt, new Date())));
  if (row) return { ...row, role: row.role as Role };

  // Verify Supabase Auth access token when configured
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (
    supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes("your-project-id")
  ) {
    try {
      const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });
      if (res.ok) {
        const user = (await res.json()) as {
          id?: string;
          email?: string;
          user_metadata?: { role?: string };
        };
        const rawRole = user.user_metadata?.role;
        const role: Role =
          rawRole === "moderator" || rawRole === "counsellor" ? rawRole : "student";
        if (user.id) {
          const loginId = (user.email ?? `supabase:${user.id}`).toLowerCase();
          let [account] = await db
            .select({ id: accounts.id })
            .from(accounts)
            .where(eq(accounts.loginId, loginId));

          if (!account) {
            [account] = await db
              .insert(accounts)
              .values({
                loginId,
                role,
                codeHash: hashCode(newToken()),
              })
              .onConflictDoNothing()
              .returning({ id: accounts.id });

            if (!account) {
              [account] = await db
                .select({ id: accounts.id })
                .from(accounts)
                .where(eq(accounts.loginId, loginId));
            }
          }

          if (account) {
            return {
              accountId: account.id,
              role,
              loginId: user.email ?? user.id,
            };
          }
        }
      }
    } catch {
      // Fall through to null on transient network errors
    }
  }

  return null;
}

const ADJ = ["Quiet", "Slow", "Early", "Late", "Patient", "Plain", "Soft", "Steady", "Small", "Warm", "Distant", "Open", "Loose", "Still", "Mild", "Kind"];
const NOUN = ["Neem", "Banyan", "Mynah", "Kite", "Monsoon", "Lantern", "Peepal", "Heron", "Teacup", "River", "Bulbul", "Gulmohar", "Window", "Ferry", "Sparrow", "Jamun"];

/** A different name in every room, so rooms cannot be cross-referenced. */
export function handleFor(sessionId: string, room: string) {
  const h = createHash("sha256").update(`${sessionId}:${room}`).digest();
  return `${ADJ[h[0] % 16]} ${NOUN[h[1] % 16]} ${10 + (h[2] % 90)}`;
}

export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export const fail = (status: number, error: string, extra: object = {}) =>
  json({ error, ...extra }, status);

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  try {
    const v = await req.json();
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
export const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Atomically claims a posting slot. Returns seconds to wait, or 0 when claimed. */
export async function claimSlot(sessionId: string, kind: "post" | "story") {
  const col = kind === "post" ? anonSessions.lastPostAt : anonSessions.lastStoryAt;
  const secs = kind === "post" ? ROOM_COOLDOWN : STORY_COOLDOWN;
  const claimed = await db
    .update(anonSessions)
    .set(kind === "post" ? { lastPostAt: sql`now()` } : { lastStoryAt: sql`now()` })
    .where(
      and(
        eq(anonSessions.id, sessionId),
        sql`(${col} is null or ${col} < now() - make_interval(secs => ${secs}))`,
      ),
    )
    .returning({ id: anonSessions.id });
  if (claimed.length) return 0;
  const [row] = await db.select({ at: col }).from(anonSessions).where(eq(anonSessions.id, sessionId));
  const elapsed = row?.at ? (Date.now() - row.at.getTime()) / 1000 : 0;
  return Math.max(1, Math.ceil(secs - elapsed));
}

let seeding: Promise<void> | null = null;
/** Applies migrations, then fills an empty database with labelled sample content. */
export function ensureSeed() {
  seeding ??= seed().catch((e) => {
    seeding = null;
    throw e;
  });
  return seeding;
}

async function seed() {
  try {
    await migrate(db, { migrationsFolder: "drizzle" });
  } catch (err: unknown) {
    const code = (err as { code?: string; cause?: { code?: string } })?.cause?.code ??
      (err as { code?: string })?.code;
    // 42P07 = relation already exists (e.g. tables created via Supabase SQL Editor)
    if (code !== "42P07") throw err;
  }
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(14416)`);
    const [existing] = await tx.select({ id: accounts.id }).from(accounts).limit(1);
    if (existing) return;

    await tx.insert(accounts).values(
      DEMO_ACCOUNTS.map((a) => ({ loginId: a.loginId, role: a.role, codeHash: hashCode(a.code) })),
    );

    for (const m of SEED_MESSAGES) {
      const [row] = await tx
        .insert(messages)
        .values({
          room: m.room,
          handle: m.handle,
          body: m.body,
          contentNote: m.note ?? null,
          status: m.status ?? "visible",
          createdAt: new Date(Date.now() - m.minutesAgo * 60_000),
        })
        .returning({ id: messages.id });
      if (m.report) {
        await tx.insert(reports).values({
          targetType: "message",
          targetId: row.id,
          place: m.report.place,
          reason: m.report.reason,
          preview: m.body,
          status: m.report.status,
          createdAt: new Date(Date.now() - m.minutesAgo * 60_000),
        });
      }
    }

    for (const s of SEED_STORIES) {
      const { pending, ...story } = s;
      const [row] = await tx
        .insert(stories)
        .values({ ...story, status: pending ? "pending" : "published" })
        .returning({ id: stories.id });
      if (pending) {
        await tx.insert(reports).values({
          targetType: "story",
          targetId: row.id,
          place: "Story wall",
          reason: "New story awaiting review",
          preview: `${s.title}\n\n${s.setback}\n\nWhat helped: ${s.takeaway}`,
        });
      }
    }
  });
}
