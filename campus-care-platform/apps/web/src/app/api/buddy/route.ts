import { and, desc, eq, gt, isNull, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { buddyPairs, messages, reports } from "@/db/schema";
import { MOODS } from "@/lib/content";
import { hasDistressCue, scrubPII } from "@/lib/safety";
import { claimSlot, fail, getAnon, handleFor, json, readBody, str } from "@/lib/server";

const MINUTES = 15;
const live = () => and(isNull(buddyPairs.endedAt), gt(buddyPairs.expiresAt, new Date()));

async function current(sessionId: string) {
  const [pair] = await db
    .select()
    .from(buddyPairs)
    .where(and(live(), or(eq(buddyPairs.sessionA, sessionId), eq(buddyPairs.sessionB, sessionId))))
    .orderBy(desc(buddyPairs.createdAt))
    .limit(1);
  return pair;
}

export async function GET(req: Request) {
  const anon = await getAnon(req);
  if (!anon) return json({ state: "idle" });
  const pair = await current(anon.id);
  if (!pair) return json({ state: "idle" });
  if (!pair.sessionB) return json({ state: "waiting", mood: pair.mood });
  const room = `buddy:${pair.id}`;
  const rows = await db
    .select()
    .from(messages)
    .where(and(eq(messages.room, room), eq(messages.status, "visible")))
    .orderBy(messages.id);
  const other = pair.sessionA === anon.id ? pair.sessionB : pair.sessionA;
  return json({
    state: "paired",
    mood: pair.mood,
    expiresAt: pair.expiresAt,
    you: handleFor(anon.id, room),
    buddy: handleFor(other, room),
    messages: rows.map((m) => ({
      id: m.id,
      handle: m.handle,
      body: m.body,
      contentNote: null,
      createdAt: m.createdAt,
      mine: m.sessionId === anon.id,
    })),
  });
}

/** `{ mood }` looks for a buddy. `{ body }` sends to the current one. */
export async function POST(req: Request) {
  const anon = await getAnon(req);
  if (!anon) return fail(401, "Your anonymous session ended. Try again.");
  const input = await readBody(req);
  const pair = await current(anon.id);

  if (input.body !== undefined) {
    if (!pair?.sessionB) return fail(409, "This chat has ended.");
    const raw = str(input.body, 600);
    if (!raw) return fail(400, "Write something first.");
    const wait = await claimSlot(anon.id, "post");
    if (wait) return fail(429, "One message at a time keeps it calm.", { retryAfter: wait });
    const room = `buddy:${pair.id}`;
    const held = hasDistressCue(raw);
    const body = scrubPII(raw);
    const [row] = await db
      .insert(messages)
      .values({ room, sessionId: anon.id, handle: handleFor(anon.id, room), body, status: held ? "held" : "visible" })
      .returning({ id: messages.id });
    if (held)
      await db.insert(reports).values({
        targetType: "message",
        targetId: row.id,
        place: "Mood Buddy",
        reason: "Possible distress, held before posting",
        preview: body,
        status: "escalated",
      });
    return json({ status: held ? "held" : "visible", cooldown: 15 }, 201);
  }

  if (pair) return json({ state: pair.sessionB ? "paired" : "waiting" });
  const mood = MOODS.find((m) => m === input.mood);
  if (!mood) return fail(400, "Choose how you are arriving first.");

  const state = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(14417)`);
    const [open] = await tx
      .select({ id: buddyPairs.id })
      .from(buddyPairs)
      .where(and(live(), isNull(buddyPairs.sessionB), ne(buddyPairs.sessionA, anon.id)))
      .orderBy(buddyPairs.createdAt)
      .limit(1);
    const expiresAt = new Date(Date.now() + MINUTES * 60_000);
    if (open) {
      await tx.update(buddyPairs).set({ sessionB: anon.id, expiresAt }).where(eq(buddyPairs.id, open.id));
      return "paired";
    }
    // An abandoned search should not catch someone later, so waiting is short.
    await tx.insert(buddyPairs).values({ sessionA: anon.id, mood, expiresAt: new Date(Date.now() + 2 * 60_000) });
    return "waiting";
  });
  return json({ state }, 201);
}

/** Ends the chat for both people and deletes what was delivered. */
export async function DELETE(req: Request) {
  const anon = await getAnon(req);
  const pair = anon && (await current(anon.id));
  if (pair) {
    await db.update(buddyPairs).set({ endedAt: new Date() }).where(eq(buddyPairs.id, pair.id));
    await db.delete(messages).where(and(eq(messages.room, `buddy:${pair.id}`), eq(messages.status, "visible")));
  }
  return json({ ok: true });
}
