import "server-only";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from "@/db";
import { accounts, roleSessions } from "@/db/schema";
import { DEMO_ACCOUNTS, type Role } from "./content";

export const sha = (v: string) => createHash("sha256").update(v).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");

const hashCode = (code: string, salt = randomBytes(16).toString("hex")) =>
  `${salt}:${scryptSync(code, salt, 32).toString("hex")}`;

export function verifyCode(code: string, stored: string) {
  const [salt, hex] = stored.split(":");
  return timingSafeEqual(scryptSync(code, salt, 32), Buffer.from(hex, "hex"));
}

const bearer = (req: Request) => req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];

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
  if (supabaseUrl && supabaseAnonKey && !supabaseUrl.includes("your-project-id")) {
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

export const str = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

let seeding: Promise<void> | null = null;

/** Applies Drizzle migrations and seeds demo accounts when the accounts table is empty. */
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
    const code =
      (err as { code?: string; cause?: { code?: string } })?.cause?.code ??
      (err as { code?: string })?.code;
    // 42P07 = relation already exists
    if (code !== "42P07") throw err;
  }

  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(14416)`);
    const [existing] = await tx.select({ id: accounts.id }).from(accounts).limit(1);
    if (existing) return;

    await tx.insert(accounts).values(
      DEMO_ACCOUNTS.map((a) => ({
        loginId: a.loginId,
        role: a.role,
        codeHash: hashCode(a.code),
      })),
    );
  });
}
