import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reports, stories } from "@/db/schema";
import { CATEGORIES, CONTENT_NOTES } from "@/lib/content";
import { hasDistressCue, scrubPII } from "@/lib/safety";
import { claimSlot, ensureSeed, fail, getAnon, json, readBody, str } from "@/lib/server";

const fields = {
  id: stories.id,
  title: stories.title,
  setback: stories.setback,
  takeaway: stories.takeaway,
  category: stories.category,
  triggers: stories.triggers,
  status: stories.status,
};

export async function GET(req: Request) {
  await ensureSeed();
  const anon = await getAnon(req);
  const published = await db.select(fields).from(stories).where(eq(stories.status, "published")).orderBy(desc(stories.id)).limit(60);
  const mine = anon
    ? await db.select(fields).from(stories).where(and(eq(stories.sessionId, anon.id))).orderBy(desc(stories.id))
    : [];
  return json({ stories: published, mine });
}

export async function POST(req: Request) {
  const anon = await getAnon(req);
  if (!anon) return fail(401, "Your anonymous session ended. Submit again to start a new one.");
  const input = await readBody(req);
  const title = scrubPII(str(input.title, 90));
  const setback = scrubPII(str(input.setback, 900));
  const takeaway = scrubPII(str(input.takeaway, 600));
  const category = CATEGORIES.find((c) => c.id === input.category)?.id;
  if (!title || !setback || !takeaway || !category)
    return fail(400, "A title, what happened, what helped and a category are all needed.");
  const triggers = CONTENT_NOTES.filter((n) => Array.isArray(input.triggers) && input.triggers.includes(n));

  const wait = await claimSlot(anon.id, "story");
  if (wait) return fail(429, `You can send another story in ${wait} seconds.`, { retryAfter: wait });

  const distress = hasDistressCue(`${title} ${setback} ${takeaway}`);
  await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(stories)
      .values({ sessionId: anon.id, title, setback, takeaway, category, triggers: [...triggers] })
      .returning({ id: stories.id });
    await tx.insert(reports).values({
      targetType: "story",
      targetId: row.id,
      place: "Story wall",
      reason: distress ? "New story, possible distress" : "New story awaiting review",
      preview: `${title}\n\n${setback}\n\nWhat helped: ${takeaway}`,
      status: distress ? "escalated" : "pending",
    });
  });
  return json({ status: "pending" }, 201);
}
