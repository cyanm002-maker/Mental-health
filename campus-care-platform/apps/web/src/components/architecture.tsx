"use client";
import { useState } from "react";
import { Dialog } from "./ui";

const PARTS = [
  ["apps/web", "The interface. Holds planner, notes, drafts and saved stories in the browser only."],
  ["apps/api", "Node.js and Express 5 modular monolith: sessions, rooms, stories, moderation, crisis."],
  ["workers/moderation-worker", "Reads queued posts from Redis, flags cue phrases and contact details, routes to people."],
  ["packages/shared-contracts", "Request and response types shared by all three."],
];
const ROUTES: [string, string, string, boolean?][] = [
  ["GET", "/healthz", "Service and database check", true],
  ["GET", "/api/crisis/resources", "Helpline and campus contacts", true],
  ["POST", "/api/sessions/anon", "Random 12-hour token. No personal details"],
  ["GET, POST", "/api/rooms/:slug/messages", "Read or post, limited to one every 15 seconds"],
  ["GET, POST", "/api/stories", "Published stories, or submit one for review", true],
  ["GET, POST", "/api/moderation/reports", "Send a report, or read the queue with a role token"],
];

export function ArchitectureDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [result, setResult] = useState<Record<string, string>>({});
  async function check(path: string) {
    const t = performance.now();
    let text: string;
    try {
      const r = await fetch(path);
      text = `${r.status} in ${Math.round(performance.now() - t)} ms`;
    } catch {
      text = "No response";
    }
    setResult((p) => ({ ...p, [path]: text }));
  }
  return (
    <Dialog open={open} onClose={onClose} drawer title="Architecture and API">
      <p className="text-slate-700">
        The planned production shape is below. This prototype serves the same paths from Next.js route handlers backed by PostgreSQL. Redis and the worker are not running here: rate limits and flagging happen inside the request.
      </p>
      <h3 className="mt-6 mb-2 text-lg font-bold">Planned layout</h3>
      <dl className="divide-y divide-line border-y border-line">
        {PARTS.map(([k, v]) => (
          <div key={k} className="py-3"><dt className="font-mono text-sm font-semibold">{k}</dt><dd className="mt-0.5 text-[0.95rem] text-slate-700">{v}</dd></div>
        ))}
        <div className="py-3"><dt className="font-mono text-sm font-semibold">PostgreSQL, Redis</dt><dd className="mt-0.5 text-[0.95rem] text-slate-700">PostgreSQL stores shared content. Redis holds rate limits and the queue.</dd></div>
      </dl>
      <h3 className="mt-6 mb-2 text-lg font-bold">MVP routes</h3>
      <ul className="divide-y divide-line border-y border-line">
        {ROUTES.map(([m, p, d, live]) => (
          <li key={p} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="font-mono text-sm font-semibold break-words">{m} {p}</p>
              <p className="text-[0.95rem] text-slate-700">{d}</p>
              {result[p] && <p role="status" className="text-sm font-semibold text-sage-600">{result[p]}</p>}
            </div>
            {live && <button className="btn btn-line shrink-0" aria-label={`Check ${p}`} onClick={() => check(p)}>Check</button>}
          </li>
        ))}
      </ul>
      <h3 className="mt-6 mb-2 text-lg font-bold">Session tokens</h3>
      <p className="text-slate-700">Peer and role tokens are separate random strings, stored hashed. They sit in tab storage under different names and are sent by different code, so a login never travels with a room message.</p>
    </Dialog>
  );
}
