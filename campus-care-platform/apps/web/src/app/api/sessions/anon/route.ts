import { eq } from "drizzle-orm";
import { db } from "@/db";
import { anonSessions } from "@/db/schema";
import { ensureSeed, getAnon, json, newToken, sha } from "@/lib/server";

export async function POST() {
  await ensureSeed();
  const token = newToken();
  const expiresAt = new Date(Date.now() + 12 * 3600_000);
  await db.insert(anonSessions).values({ tokenHash: sha(token), expiresAt });
  return json({ token, expiresAt }, 201);
}

/** Forgetting a session unlinks every post from it. */
export async function DELETE(req: Request) {
  const anon = await getAnon(req);
  if (anon) await db.delete(anonSessions).where(eq(anonSessions.id, anon.id));
  return json({ ok: true });
}
