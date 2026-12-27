import { and, asc, desc, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import { auditLog, buddyPairs, messages, reports } from "@/db/schema";
import { REPORT_REASONS, roomBySlug } from "@/lib/content";
import { ensureSeed, fail, getAnon, getStaff, json, readBody } from "@/lib/server";

/** Staff queue. Handles and session ids are never selected. */
export async function GET(req: Request) {
  await ensureSeed();
  const staff = await getStaff(req);
  if (!staff) return fail(401, "Sign in to open the console.");
  if (staff.role === "student") return fail(403, "The console is for moderators and counsellors.");
  const rows = await db
    .select()
    .from(reports)
    .where(staff.role === "counsellor" ? ne(reports.status, "pending") : undefined)
    .orderBy(desc(reports.id))
    .limit(150);
  const audit = rows.length
    ? await db.select().from(auditLog).where(inArray(auditLog.reportId, rows.map((r) => r.id))).orderBy(asc(auditLog.id))
    : [];
  return json({
    role: staff.role,
    items: rows.map((r) => ({ ...r, audit: audit.filter((a) => a.reportId === r.id) })),
  });
}

/** A student reports a message. We keep the reason, not who reported it. */
export async function POST(req: Request) {
  const anon = await getAnon(req);
  if (!anon) return fail(401, "Your anonymous session ended. Try again.");
  const input = await readBody(req);
  const reason = REPORT_REASONS.find((r) => r === input.reason);
  const id = Number(input.messageId);
  if (!reason || !Number.isInteger(id)) return fail(400, "Choose a reason.");
  const [msg] = await db.select().from(messages).where(and(eq(messages.id, id), eq(messages.status, "visible")));
  if (!msg) return fail(404, "That message is no longer visible.");
  if (msg.room.startsWith("buddy:")) {
    const [pair] = await db.select().from(buddyPairs).where(eq(buddyPairs.id, msg.room.slice(6)));
    if (!pair || (pair.sessionA !== anon.id && pair.sessionB !== anon.id)) return fail(404, "That message is no longer visible.");
  }
  const [open] = await db
    .select({ id: reports.id })
    .from(reports)
    .where(and(eq(reports.targetType, "message"), eq(reports.targetId, id), ne(reports.status, "resolved")));
  if (!open)
    await db.insert(reports).values({
      targetType: "message",
      targetId: id,
      place: roomBySlug(msg.room)?.name ?? "Mood Buddy",
      reason,
      preview: msg.body,
      status: reason === "I am worried about this person" ? "escalated" : "pending",
    });
  return json({ ok: true }, 201);
}
