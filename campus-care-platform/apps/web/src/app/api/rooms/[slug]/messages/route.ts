import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { messages, reports } from "@/db/schema";
import { CONTENT_NOTES, roomBySlug } from "@/lib/content";
import { hasDistressCue, scrubPII } from "@/lib/safety";
import { claimSlot, ensureSeed, fail, getAnon, handleFor, json, readBody, ROOM_COOLDOWN, str } from "@/lib/server";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const { slug } = await params;
  if (!roomBySlug(slug)) return fail(404, "That room does not exist.");
  await ensureSeed();
  const anon = await getAnon(req);
  const rows = await db
    .select()
    .from(messages)
    .where(and(eq(messages.room, slug), eq(messages.status, "visible")))
    .orderBy(desc(messages.id))
    .limit(80);
  return json({
    you: anon ? handleFor(anon.id, slug) : null,
    messages: rows.reverse().map((m) => ({
      id: m.id,
      handle: m.handle,
      body: m.body,
      contentNote: m.contentNote,
      createdAt: m.createdAt,
      mine: !!anon && m.sessionId === anon.id,
    })),
  });
}

export async function POST(req: Request, { params }: Ctx) {
  const { slug } = await params;
  const room = roomBySlug(slug);
  if (!room) return fail(404, "That room does not exist.");
  const anon = await getAnon(req);
  if (!anon) return fail(401, "Your anonymous session ended. Send again to start a new one.");
  const input = await readBody(req);
  const raw = str(input.body, 600);
  if (!raw) return fail(400, "Write something first.");

  const wait = await claimSlot(anon.id, "post");
  if (wait) return fail(429, "Rooms are kept slow on purpose.", { retryAfter: wait });

  const body = scrubPII(raw);
  const held = hasDistressCue(raw);
  const note = CONTENT_NOTES.find((n) => n === input.contentNote) ?? null;
  await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(messages)
      .values({
        room: slug,
        sessionId: anon.id,
        handle: handleFor(anon.id, slug),
        body,
        contentNote: note,
        status: held ? "held" : "visible",
      })
      .returning({ id: messages.id });
    if (held)
      await tx.insert(reports).values({
        targetType: "message",
        targetId: row.id,
        place: room.name,
        reason: "Possible distress, held before posting",
        preview: body,
        status: "escalated",
      });
  });
  return json({ status: held ? "held" : "visible", scrubbed: body !== raw, cooldown: ROOM_COOLDOWN }, 201);
}
