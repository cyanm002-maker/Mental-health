import { index, integer, jsonb, pgTable, serial, text, timestamp, uuid } from "drizzle-orm/pg-core";

const at = (name: string) => timestamp(name, { withTimezone: true });

/** Anonymous sessions. No name, email, device or IP columns exist, by design. */
export const anonSessions = pgTable("anon_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  tokenHash: text("token_hash").notNull().unique(),
  createdAt: at("created_at").notNull().defaultNow(),
  expiresAt: at("expires_at").notNull(),
  lastPostAt: at("last_post_at"),
  lastStoryAt: at("last_story_at"),
});

/** `room` is a room slug, or `buddy:<uuid>` for a temporary 1-on-1 chat. */
export const messages = pgTable(
  "messages",
  {
    id: serial("id").primaryKey(),
    room: text("room").notNull(),
    sessionId: uuid("session_id").references(() => anonSessions.id, { onDelete: "set null" }),
    handle: text("handle").notNull(),
    body: text("body").notNull(),
    contentNote: text("content_note"),
    status: text("status").notNull().default("visible"), // visible | held | hidden
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [index("messages_room_idx").on(t.room, t.id)],
);

export const stories = pgTable("stories", {
  id: serial("id").primaryKey(),
  sessionId: uuid("session_id").references(() => anonSessions.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  setback: text("setback").notNull(),
  takeaway: text("takeaway").notNull(),
  category: text("category").notNull(),
  triggers: jsonb("triggers").$type<string[]>().notNull().default([]),
  status: text("status").notNull().default("pending"), // pending | published | hidden
  createdAt: at("created_at").notNull().defaultNow(),
});

export const buddyPairs = pgTable("buddy_pairs", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionA: uuid("session_a").notNull().references(() => anonSessions.id, { onDelete: "cascade" }),
  sessionB: uuid("session_b").references(() => anonSessions.id, { onDelete: "cascade" }),
  mood: text("mood").notNull(),
  createdAt: at("created_at").notNull().defaultNow(),
  expiresAt: at("expires_at").notNull(),
  endedAt: at("ended_at"),
});

/** Moderation queue. The reporter is never recorded. */
export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  targetType: text("target_type").notNull(), // message | story
  targetId: integer("target_id").notNull(),
  place: text("place").notNull(),
  reason: text("reason").notNull(),
  preview: text("preview").notNull(),
  status: text("status").notNull().default("pending"), // pending | escalated | resolved
  outcome: text("outcome"),
  createdAt: at("created_at").notNull().defaultNow(),
});

export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").notNull().references(() => reports.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  action: text("action").notNull(),
  note: text("note"),
  createdAt: at("created_at").notNull().defaultNow(),
});

/** Role accounts live apart from anonymous sessions; there is no key joining them. */
export const accounts = pgTable("accounts", {
  id: serial("id").primaryKey(),
  loginId: text("login_id").notNull().unique(),
  role: text("role").notNull(), // moderator | counsellor | student
  codeHash: text("code_hash").notNull(),
});

export const roleSessions = pgTable("role_sessions", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: at("expires_at").notNull(),
});

export const slotRequests = pgTable("slot_requests", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  resourceId: text("resource_id").notNull(),
  preferred: text("preferred").notNull(),
  status: text("status").notNull().default("requested"), // requested | acknowledged
  createdAt: at("created_at").notNull().defaultNow(),
});
