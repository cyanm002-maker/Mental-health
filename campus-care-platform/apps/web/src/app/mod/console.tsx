"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useShell } from "@/components/shell";
import { Notice } from "@/components/ui";
import { ApiError, errText, roleApi, setStaffToken, timeAgo } from "@/lib/client";
import { RESOURCES, type QueueItem, type SlotRequest } from "@/lib/content";

type Tab = "pending" | "escalated" | "resolved" | "slots";
const TABS: Record<Tab, string> = { pending: "Pending", escalated: "Escalated", resolved: "Resolved", slots: "Slot requests" };
const EMPTY: Record<Tab, string> = {
  pending: "Nothing is waiting. You can step away.",
  escalated: "No escalated items right now.",
  resolved: "Items appear here once someone has decided on them.",
  slots: "No students have asked for a slot yet.",
};
const DID: Record<string, string> = { approve: "Approved", hide: "Hidden", escalate: "Escalated" };

export function Console() {
  const [data, setData] = useState<{ role: string; items: QueueItem[] } | null>(null);
  const [slots, setSlots] = useState<SlotRequest[]>([]);
  const [err, setErr] = useState<{ text: string; auth: boolean } | null>(null);
  const [tab, setTab] = useState<Tab | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const router = useRouter();
  const { toast } = useShell();

  useEffect(() => {
    let live = true;
    const load = () =>
      roleApi<{ role: string; items: QueueItem[] }>("/api/moderation/reports").then(async (d) => {
        const s = d.role === "counsellor" ? (await roleApi<{ requests: SlotRequest[] }>("/api/slots")).requests : [];
        if (live) { setData(d); setSlots(s); setErr(null); }
      }).catch((e) => live && setErr({ text: errText(e), auth: e instanceof ApiError && (e.status === 401 || e.status === 403) }));
    load();
    const t = setInterval(load, 20_000);
    return () => { live = false; clearInterval(t); };
  }, [tick]);

  if (err?.auth)
    return (
      <div className="mx-auto max-w-lg px-4 pt-20 text-center">
        <h1 className="text-3xl font-bold">The console is for moderators and counsellors</h1>
        <p className="mt-3 text-slate-700">{err.text}</p>
        <div className="mt-6 flex justify-center gap-3"><Link href="/login" className="btn btn-primary">Go to login</Link><Link href="/rooms" className="btn btn-line">Continue anonymously</Link></div>
      </div>
    );
  if (!data) return <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">{err ? <Notice tone="terra">{err.text}</Notice> : <p className="text-slate-600">Opening the queue</p>}</div>;

  const counsellor = data.role === "counsellor";
  const active = tab ?? (counsellor ? "escalated" : "pending");
  const tabs: Tab[] = counsellor ? ["escalated", "slots", "resolved"] : ["pending", "escalated", "resolved"];
  const list = data.items.filter((i) => i.status === active);
  const item = list.find((i) => i.id === picked) ?? list[0];

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="text-3xl font-bold">{counsellor ? "Counsellor queue" : "Moderation queue"}</h1><p className="mt-1 text-slate-700">Authors, their made-up names and session codes are left out. Contact details were removed before saving.</p></div>
        <button className="btn btn-line" onClick={async () => { await roleApi("/api/auth/session", "DELETE").catch(() => {}); setStaffToken(null); router.push("/login"); }}>Log out</button>
      </div>
      {err && <div className="mt-4"><Notice tone="terra">{err.text}</Notice></div>}
      <div role="group" aria-label="Queue" className="mt-6 flex flex-wrap gap-2 border-b border-line pb-4">
        {tabs.map((t) => <button key={t} className="chip" aria-pressed={active === t} onClick={() => { setTab(t); setPicked(null); }}>{TABS[t]} ({t === "slots" ? slots.filter((s) => s.status === "requested").length : data.items.filter((i) => i.status === t).length})</button>)}
      </div>

      {active === "slots" ? (
        <ul className="mt-5 max-w-3xl divide-y divide-line">
          {!slots.length && <li className="py-10 text-slate-700">{EMPTY.slots}</li>}
          {slots.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
              <div className="mr-auto"><p className="font-semibold">{s.loginId}, {s.preferred.toLowerCase()}</p><p className="text-slate-600">For {RESOURCES.find((r) => r.id === s.resourceId)?.name}, {timeAgo(s.createdAt)}</p></div>
              {s.status === "requested" ? <button className="btn btn-line" onClick={async () => { try { await roleApi("/api/slots", "PATCH", { id: s.id }); setTick((t) => t + 1); } catch (e) { toast(errText(e)); } }}>Mark as seen</button> : <span className="font-semibold text-sage-600">Seen</span>}
            </li>
          ))}
        </ul>
      ) : !list.length ? (
        <p className="py-16 text-center text-lg text-slate-700">{EMPTY[active]}</p>
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-[21rem_minmax(0,1fr)]">
          <ul className="space-y-1 max-lg:max-h-64 max-lg:overflow-y-auto lg:max-h-[calc(100dvh-20rem)] lg:min-h-80 lg:overflow-y-auto">
            {list.map((i) => (
              <li key={i.id}>
                <button onClick={() => setPicked(i.id)} aria-current={i.id === item?.id} className="w-full rounded-ctl px-4 py-3 text-left hover:bg-sage-100 aria-[current=true]:bg-sage-200">
                  <span className="block font-semibold">{i.reason}</span><span className="block text-sm text-slate-700">{i.place}, {timeAgo(i.createdAt)}</span>
                </button>
              </li>
            ))}
          </ul>
          {item && <Detail key={item.id} item={item} counsellor={counsellor} onDone={(a) => { setPicked(null); setTick((t) => t + 1); toast(`${DID[a]}. Added to the audit record.`); }} />}
        </div>
      )}
    </div>
  );
}

function Detail({ item, counsellor, onDone }: { item: QueueItem; counsellor: boolean; onDone: (action: string) => void }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function act(action: string) {
    setBusy(true);
    setErr("");
    try { await roleApi(`/api/moderation/reports/${item.id}`, "PATCH", { action, note }); onDone(action); }
    catch (e) { setErr(errText(e)); setBusy(false); }
  }
  const story = item.targetType === "story";
  return (
    <article className="panel p-5 sm:p-7">
      <h2 className="text-2xl font-bold">{item.reason}</h2>
      <p className="mt-1 text-slate-600">Item {item.id}. {story ? "Story" : "Message"} from {item.place}. Author not shown.</p>
      <div className="mt-5 rounded-ctl bg-slate-100 p-5"><p className="voice text-lg whitespace-pre-wrap">{item.preview}</p></div>
      {item.status !== "resolved" ? (
        <div className="mt-6">
          <label className="block font-semibold">Note for the audit record<textarea className="field mt-1 font-normal" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} aria-describedby="note-help" /></label>
          <p id="note-help" className="mt-1 text-sm text-slate-600">Describe the decision, not the person. Contact details are removed when it saves.</p>
          {err && <p role="alert" className="mt-2 text-terra-800">{err}</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            <button className="btn btn-primary" disabled={busy} onClick={() => act("approve")}>{story ? "Approve and publish" : "Approve"}</button>
            <button className="btn btn-line" disabled={busy} onClick={() => act("hide")}>Hide</button>
            {item.status === "pending" && !counsellor && <button className="btn btn-crisis" disabled={busy} onClick={() => act("escalate")}>Escalate to counsellor</button>}
          </div>
        </div>
      ) : <p className="mt-5 text-lg font-semibold">{item.outcome === "approved" ? "Approved and visible to students." : "Hidden from students."}</p>}
      <section className="mt-7 border-t border-line pt-4">
        <h3 className="font-bold">Audit record</h3>
        <ul className="mt-2 space-y-2 text-[0.95rem] text-slate-700">
          <li>Added to the queue, {timeAgo(item.createdAt)}</li>
          {item.audit.map((a) => <li key={a.id}><strong>{DID[a.action]}</strong> by a {a.role}, {timeAgo(a.createdAt)}{a.note && <span className="block">{a.note}</span>}</li>)}
        </ul>
      </section>
    </article>
  );
}
