import { eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts, roleSessions } from "@/db/schema";
import { ensureSeed, fail, getStaff, json, newToken, readBody, sha, str, verifyCode } from "@/lib/server";

const attempts = new Map<string, { n: number; until: number }>();

export async function GET(req: Request) {
  const staff = await getStaff(req);
  return staff ? json({ role: staff.role, loginId: staff.loginId }) : fail(401, "Not signed in.");
}

export async function POST(req: Request) {
  await ensureSeed();
  const input = await readBody(req);
  const loginId = str(input.loginId, 60).toLowerCase();
  const code = str(input.code, 100);
  const role = str(input.role, 20);
  if (!loginId || !code) return fail(400, "Enter both your ID and access code.");

  const seen = attempts.get(loginId);
  if (seen && seen.until > Date.now() && seen.n >= 8)
    return fail(429, "Too many attempts. Wait a few minutes and try again.");

  const [account] = await db.select().from(accounts).where(eq(accounts.loginId, loginId));
  if (!account || account.role !== role || !verifyCode(code, account.codeHash)) {
    const active = seen && seen.until > Date.now() ? seen.n : 0;
    if (attempts.size > 5000) attempts.clear();
    attempts.set(loginId, { n: active + 1, until: Date.now() + 5 * 60_000 });
    return fail(401, "That ID and code do not match the role you chose.");
  }
  attempts.delete(loginId);
  const token = newToken();
  await db.insert(roleSessions).values({
    accountId: account.id,
    tokenHash: sha(token),
    expiresAt: new Date(Date.now() + 8 * 3600_000),
  });
  return json({ token, role: account.role }, 201);
}

export async function DELETE(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (token) await db.delete(roleSessions).where(eq(roleSessions.tokenHash, sha(token)));
  return json({ ok: true });
}
