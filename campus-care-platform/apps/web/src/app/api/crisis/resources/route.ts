import { HELPLINE, RESOURCES } from "@/lib/content";

/** Static on purpose: crisis details must load even if the database is down. */
export function GET() {
  return Response.json({ helpline: { ...HELPLINE, hours: "24/7", cost: "free" }, campus: RESOURCES });
}
