import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts, slotRequests } from "@/db/schema";
import { RESOURCES } from "@/lib/content";
import { fail, getStaff, json, readBody, str } from "@/lib/server";

export async function GET(req: Request) {
  const user = await getStaff(req);
  if (!user || user.role === "moderator") return fail(403, "Slot requests are for students and counsellors.");
  const rows = await db
    .select({
      id: slotRequests.id,
      resourceId: slotRequests.resourceId,
      preferred: slotRequests.preferred,
      status: slotRequests.status,
      createdAt: slotRequests.createdAt,
      loginId: accounts.loginId,
    })
    .from(slotRequests)
    .innerJoin(accounts, eq(accounts.id, slotRequests.accountId))
    .where(user.role === "student" ? eq(slotRequests.accountId, user.accountId) : undefined)
    .orderBy(desc(slotRequests.id))
    .limit(50);
  return json({ requests: rows });
}

export async function POST(req: Request) {
  const user = await getStaff(req);
  if (user?.role !== "student") return fail(403, "Sign in as a student to request a slot.");
  const input = await readBody(req);
  const resource = RESOURCES.find((r) => r.id === input.resourceId && r.kind === "counsellor");
  const preferred = ["Morning", "Afternoon", "Evening"].find((p) => p === input.preferred);
  if (!resource || !preferred) return fail(400, "Choose a time of day.");
  const [open] = await db
    .select({ id: slotRequests.id })
    .from(slotRequests)
    .where(and(eq(slotRequests.accountId, user.accountId), eq(slotRequests.resourceId, resource.id), eq(slotRequests.status, "requested")));
  if (open) return fail(409, "You already have an open request here.");
  await db.insert(slotRequests).values({ accountId: user.accountId, resourceId: resource.id, preferred });
  return json({ ok: true }, 201);
}

export async function PATCH(req: Request) {
  const user = await getStaff(req);
  if (user?.role !== "counsellor") return fail(403, "Only counsellors can acknowledge requests.");
  const id = Number(str(String((await readBody(req)).id), 12));
  if (!Number.isInteger(id)) return fail(400, "Unknown request.");
  await db.update(slotRequests).set({ status: "acknowledged" }).where(eq(slotRequests.id, id));
  return json({ ok: true });
}
