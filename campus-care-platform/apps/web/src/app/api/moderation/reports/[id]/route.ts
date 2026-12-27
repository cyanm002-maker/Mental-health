import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { auditLog, messages, reports, stories } from "@/db/schema";
import { scrubPII } from "@/lib/safety";
import { fail, getStaff, json, readBody, str } from "@/lib/server";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const staff = await getStaff(req);
  if (!staff) return fail(401, "Your session ended. Sign in again.");
  if (staff.role === "student") return fail(403, "The console is for moderators and counsellors.");
  const id = Number((await params).id);
  const input = await readBody(req);
  const action = ["approve", "hide", "escalate"].find((a) => a === input.action);
  if (!action || !Number.isInteger(id)) return fail(400, "Unknown action.");
  const note = scrubPII(str(input.note, 300)) || null;

  const done = await db.transaction(async (tx) => {
    const [report] = await tx
      .update(reports)
      .set(action === "escalate" ? { status: "escalated" } : { status: "resolved", outcome: action === "approve" ? "approved" : "hidden" })
      .where(and(eq(reports.id, id), ne(reports.status, "resolved"), staff.role === "counsellor" ? eq(reports.status, "escalated") : undefined))
      .returning();
    if (!report) return false;
    if (report.targetType === "story") {
      const status = { approve: "published", hide: "hidden", escalate: "pending" }[action]!;
      await tx.update(stories).set({ status }).where(eq(stories.id, report.targetId));
    } else {
      const status = { approve: "visible", hide: "hidden", escalate: "held" }[action]!;
      await tx.update(messages).set({ status }).where(eq(messages.id, report.targetId));
    }
    await tx.insert(auditLog).values({ reportId: id, role: staff.role, action, note });
    return true;
  });
  return done ? json({ ok: true }) : fail(409, "Someone else has already handled this item.");
}
