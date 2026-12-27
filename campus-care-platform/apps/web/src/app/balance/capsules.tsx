"use client";
import { Mail, MailOpen } from "lucide-react";
import { useState, type FormEvent } from "react";
import { PrivacyBadge } from "@/components/ui";
import { useLocal, useMounted } from "@/lib/client";

type Capsule = { id: number; text: string; openAt: number; opened: boolean };
const NONE: Capsule[] = [];

export function Capsules() {
  const [list, setList] = useLocal<Capsule[]>("cc.capsules", NONE);
  const [text, setText] = useLocal<string>("cc.draft.capsule", "");
  const [days, setDays] = useState(7);
  const mounted = useMounted();
  const [now] = useState(() => Date.now());
  const date = (t: number) => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "long" });

  function seal(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    const t = Date.now();
    setList((p) => [{ id: t, text: text.trim(), openAt: t + days * 86_400_000, opened: false }, ...p]);
    setText(null);
  }
  const set = (id: number, opened: boolean) => setList((p) => p.map((c) => (c.id === id ? { ...c, opened } : c)));

  return (
    <section className="mt-16 grid gap-8 lg:grid-cols-2" aria-labelledby="capsules">
      <form onSubmit={seal}>
        <div className="flex flex-wrap items-center gap-3"><h2 id="capsules" className="text-3xl font-bold">A note to your future self</h2><PrivacyBadge kind="local" /></div>
        <p className="mt-2 text-slate-700">Write what you would want to hear once this week is behind you.</p>
        <label><span className="sr-only">Your note</span><textarea className="field voice mt-4" rows={5} maxLength={1200} value={text} onChange={(e) => setText(e.target.value || null)} placeholder="Dear me, by the time you read this" /></label>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Open after" className="flex gap-2">{[7, 30].map((d) => <button type="button" key={d} className="chip" aria-pressed={days === d} onClick={() => setDays(d)}>{d} days</button>)}</div>
          <button className="btn btn-primary ml-auto" disabled={!text.trim()}>Seal the note</button>
        </div>
      </form>
      <div>
        <h3 className="text-xl font-bold">Your notes</h3>
        {!list.length && <p className="mt-2 text-slate-700">None yet. Sealed notes wait here. No reminder is sent, so come back when you feel like it.</p>}
        <ul className="mt-3 space-y-3">
          {mounted && list.map((c) => {
            const ready = c.openAt <= now;
            return (
              <li key={c.id} className="panel arrive p-4">
                <div className="flex flex-wrap items-center gap-3">
                  {c.opened ? <MailOpen size={20} aria-hidden className="text-sage-600" /> : <Mail size={20} aria-hidden className="text-terra-600" />}
                  <span className="mr-auto font-semibold">{c.opened ? "Opened" : ready ? "Ready to open" : `Opens ${date(c.openAt)}`}</span>
                  <button className="btn-text" onClick={() => set(c.id, !c.opened)}>{c.opened ? "Fold it away" : ready ? "Open" : "Open early"}</button>
                  <button className="btn-text" onClick={() => setList((p) => p.filter((x) => x.id !== c.id))}>Delete</button>
                </div>
                {c.opened && <p className="voice mt-3 whitespace-pre-wrap">{c.text}</p>}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
