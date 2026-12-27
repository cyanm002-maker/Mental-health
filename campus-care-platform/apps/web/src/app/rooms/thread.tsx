"use client";
import { MoreHorizontal, Send } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useShell } from "@/components/shell";
import { Dialog, Notice, Veil } from "@/components/ui";
import { ApiError, errText, peerApi, timeAgo, useLocal, usePrefs } from "@/lib/client";
import { CONTENT_NOTES, REPORT_REASONS, type Message, type Room } from "@/lib/content";
import { hasDistressCue } from "@/lib/safety";

export type Cooldown = readonly [number, (s: number) => void];
type Sent = { status: string; scrubbed?: boolean; cooldown: number };
const NONE: string[] = [];

export function FeedMuted({ onOpen }: { onOpen?: () => void }) {
  const [prefs, setPrefs] = usePrefs();
  return (
    <div className="grid flex-1 place-content-center justify-items-center gap-4 p-8 text-center">
      <h2 className="text-2xl font-bold">Community feeds are hidden</h2>
      <p className="max-w-sm text-slate-700">You turned these off. Nothing is waiting for you and nobody has been told.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button className="btn btn-primary" onClick={() => setPrefs({ ...prefs, hideFeeds: false })}>Show feeds again</button>
        {onOpen && <button className="btn btn-line" onClick={onOpen}>Privacy controls</button>}
      </div>
    </div>
  );
}

export function RoomThread({ room, cooldown }: { room: Room; cooldown: Cooldown }) {
  const url = `/api/rooms/${room.slug}/messages`;
  const [data, setData] = useState<{ you: string | null; messages: Message[] } | null>(null);
  const [err, setErr] = useState("");
  const [tick, setTick] = useState(0);
  const [prefs] = usePrefs();
  const [muted, setMuted] = useLocal<string[]>("cc.muted", NONE);
  const [blocked, setBlocked] = useLocal<string[]>("cc.blocked", NONE);
  const { toast } = useShell();

  useEffect(() => {
    let live = true;
    const load = () =>
      document.hidden ||
      peerApi<{ you: string | null; messages: Message[] }>(url).then(
        (d) => { if (live) { setData(d); setErr(""); } },
        (e) => live && setErr(errText(e)),
      );
    load();
    const t = setInterval(load, 5000);
    return () => { live = false; clearInterval(t); };
  }, [url, tick]);

  const id = (h: string) => `${room.slug}:${h}`;
  const shown = data?.messages.filter((m) => m.mine || !blocked.includes(id(m.handle)));
  const removed = (data?.messages.length ?? 0) - (shown?.length ?? 0);

  return (
    <>
      <Scroller count={shown?.length ?? 0}>
        {!prefs.pausePrompts && <p className="mb-6 rounded-ctl bg-sage-100 px-4 py-3 text-sage-800"><span className="font-semibold">If you want a start:</span> {room.prompt}</p>}
        {err && <Notice tone="terra">{err}</Notice>}
        {!data && !err && <p className="text-slate-600">Opening the room</p>}
        {shown?.length === 0 && (
          <div className="py-8 text-center">
            <h2 className="text-xl font-bold">Nobody has written here yet</h2>
            <p className="mx-auto mt-2 max-w-sm text-slate-700">You can leave the first line, or just sit. <Link href="/stories" className="underline underline-offset-4">Stories</Link> are there if you would rather read.</p>
          </div>
        )}
        <ul className="space-y-6">
          {shown?.map((m) => (
            <MessageItem
              key={m.id}
              m={m}
              muted={!m.mine && muted.includes(id(m.handle))}
              onMute={() => {
                const on = muted.includes(id(m.handle));
                setMuted(on ? muted.filter((x) => x !== id(m.handle)) : [...muted, id(m.handle)]);
                toast(on ? `${m.handle} is unmuted` : `${m.handle} is muted. They won't know.`);
              }}
              onBlock={() => { setBlocked([...blocked, id(m.handle)]); toast(`${m.handle} is blocked in this room. They won't know.`); }}
            />
          ))}
        </ul>
        {removed > 0 && (
          <p className="mt-6 text-sm text-slate-600">
            {removed} {removed === 1 ? "message" : "messages"} hidden from people you blocked. <button className="underline underline-offset-4" onClick={() => setBlocked(blocked.filter((b) => !b.startsWith(`${room.slug}:`)))}>Unblock in this room</button>
          </p>
        )}
      </Scroller>
      <Composer
        draftKey={`cc.draft.room.${room.slug}`}
        you={data?.you ?? null}
        notes
        cooldown={cooldown}
        send={(body, contentNote) => peerApi<Sent>(url, "POST", { body, contentNote })}
        onSent={() => setTick((t) => t + 1)}
      />
    </>
  );
}

export function Scroller({ count, children }: { count: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useRef(true);
  useEffect(() => {
    const el = ref.current;
    if (el && near.current) el.scrollTop = el.scrollHeight;
  }, [count]);
  return (
    <div
      ref={ref}
      tabIndex={0}
      role="log"
      aria-label="Conversation"
      onScroll={(e) => { const el = e.currentTarget; near.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120; }}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6"
    >
      {children}
    </div>
  );
}

export function MessageItem({ m, muted = false, onMute, onBlock, local = false }: { m: Message; muted?: boolean; onMute?: () => void; onBlock?: () => void; local?: boolean }) {
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState(false);
  return (
    <li className={`arrive max-w-[42rem] ${m.mine ? "border-l-4 border-sage-600 pl-4" : ""}`}>
      <div className="flex min-h-9 items-center gap-2 text-sm">
        <span className="font-semibold text-sage-600">{m.mine ? `You, as ${m.handle}` : m.handle}</span>
        <span className="text-slate-600">{timeAgo(m.createdAt)}</span>
        {!m.mine && !local && (
          <button className="ml-auto grid size-9 place-items-center rounded-ctl text-slate-600 hover:bg-sage-100" aria-expanded={menu} aria-label={`Mute, block or report ${m.handle}`} onClick={() => setMenu(!menu)}>
            <MoreHorizontal size={18} aria-hidden />
          </button>
        )}
      </div>
      {menu && (
        <div className="arrive mb-2 flex flex-wrap gap-2">
          {onMute && <button className="btn btn-line" onClick={() => { setMenu(false); onMute(); }}>{muted ? "Unmute" : "Mute"}</button>}
          {onBlock && <button className="btn btn-line" onClick={onBlock}>Block</button>}
          <button className="btn btn-line" onClick={() => { setMenu(false); setReport(true); }}>Report</button>
        </div>
      )}
      {muted ? <p className="text-slate-600">Muted message</p> : <Veil notes={m.contentNote ? [m.contentNote] : []}><p className="voice text-[1.06rem] whitespace-pre-wrap">{m.body}</p></Veil>}
      <ReportDialog open={report} onClose={() => setReport(false)} m={m} />
    </li>
  );
}

function ReportDialog({ open, onClose, m }: { open: boolean; onClose: () => void; m: Message }) {
  const [reason, setReason] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [err, setErr] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setState("busy");
    try {
      await peerApi("/api/moderation/reports", "POST", { messageId: m.id, reason });
      setState("done");
    } catch (x) {
      setErr(errText(x));
      setState("idle");
    }
  }
  return (
    <Dialog open={open} onClose={onClose} title={state === "done" ? "Report sent" : "Report this message"}>
      {state === "done" ? (
        <>
          <p className="text-slate-700">A moderator will read the message without either name attached. We did not save who sent the report.</p>
          <button className="btn btn-primary mt-5" onClick={onClose}>Back to the room</button>
        </>
      ) : (
        <form onSubmit={submit}>
          <fieldset className="space-y-1">
            <legend className="mb-2 text-slate-700">What is wrong with it?</legend>
            {REPORT_REASONS.map((r) => (
              <label key={r} className="flex min-h-11 items-center gap-3 rounded-ctl px-2 hover:bg-sage-100"><input type="radio" name="reason" required checked={reason === r} onChange={() => setReason(r)} className="size-4 accent-sage-600" />{r}</label>
            ))}
          </fieldset>
          {err && <p role="alert" className="mt-2 text-terra-800">{err}</p>}
          <button className="btn btn-primary mt-4" disabled={state === "busy" || !reason}>Send report</button>
        </form>
      )}
    </Dialog>
  );
}

export function Composer({ draftKey, you, notes = false, cooldown: [left, startCooldown], send, onSent }: {
  draftKey: string;
  you: string | null;
  notes?: boolean;
  cooldown: Cooldown;
  send: (body: string, note: string) => Promise<Sent>;
  onSent: () => void;
}) {
  const [draft, setDraft] = useLocal<string>(draftKey, "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<{ text: string; tone: "sage" | "terra" } | null>(null);
  const [asked, setAsked] = useState(false);
  const { openCrisis } = useShell();
  const cue = hasDistressCue(draft);
  const toMod = cue && asked;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body || busy || left) return;
    setInfo(null);
    if (cue && !asked) {
      setAsked(true);
      openCrisis("cue");
      return;
    }
    setBusy(true);
    try {
      const r = await send(body, note);
      setDraft(null);
      setNote("");
      setAsked(false);
      startCooldown(r.cooldown);
      if (r.status === "held") setInfo({ tone: "terra", text: "A moderator has this now, and it is not in the room. They may not see it straight away. Tele-MANAS answers at any hour on 14416." });
      else if (r.scrubbed) setInfo({ tone: "sage", text: "Sent. We took out a contact detail to keep you anonymous." });
      onSent();
    } catch (x) {
      if (x instanceof ApiError && x.retryAfter) startCooldown(x.retryAfter);
      setInfo({ tone: "terra", text: errText(x) });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="border-t border-line bg-canvas px-4 py-3 sm:px-6">
      {info && <div className="mb-3"><Notice tone={info.tone}>{info.text}</Notice></div>}
      {toMod && <div className="mb-3"><Notice tone="terra">If you send this, it goes to a moderator and not the room. For an answer right now, <button type="button" className="font-semibold underline underline-offset-4" onClick={() => openCrisis("cue")}>see the helpline</button>.</Notice></div>}
      <div className="flex items-end gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Your message</span>
          <textarea className="field voice block max-h-36 resize-none" rows={2} maxLength={600} value={draft} placeholder="Write as much or as little as you like" onChange={(e) => setDraft(e.target.value || null)} />
        </label>
        <button className="btn btn-primary min-w-[4.5rem] self-stretch" disabled={!draft.trim() || busy || left > 0}>
          {left > 0 ? <span className="tabular-nums">{left}s</span> : toMod ? "Send to moderator" : <><Send size={17} aria-hidden /> Send</>}
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-slate-600">
        <span aria-live="polite">{left > 0 ? "Rooms are slow on purpose. You can write while you wait." : you ? `You are ${you} here. Drafts stay on this device.` : "You get a made-up name when you send."}</span>
        {notes && (
          <select aria-label="Add a content note" value={note} onChange={(e) => setNote(e.target.value)} className="min-h-9 rounded-ctl border border-[#8b958f] bg-paper px-2 text-slate-900">
            <option value="">No content note</option>
            {CONTENT_NOTES.map((n) => <option key={n}>{n}</option>)}
          </select>
        )}
      </div>
    </form>
  );
}
