export const DEMO_ACCOUNTS = [
  { role: "moderator", loginId: "moderator-01", code: "quiet-review" },
  { role: "counsellor", loginId: "counsellor-01", code: "open-door" },
  { role: "student", loginId: "student-01", code: "own-pace" },
] as const;

export type Role = (typeof DEMO_ACCOUNTS)[number]["role"];
