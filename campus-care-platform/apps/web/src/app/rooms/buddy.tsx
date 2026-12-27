"use client";
import { useEffect, useRef, useState } from "react";
import { useShell } from "@/components/shell";
import { Notice } from "@/components/ui";
import { errText, peerApi } from "@/lib/client";
import { MOODS, type Message } from "@/lib/content";
import { Composer, MessageItem, Scroller, type Cooldown } from "./thread";

type State =
  | { state: "idle" }
  | { state: "waiting"; mood: string }
  | { state: "paired"; mood: string; expiresAt: string; you: string; buddy: string; messages: Message[] };

const LINES = [
  "Hi. I'm a scripted example, not a person. A real buddy might ask: what's been taking up the most room today?",
  "That sounds tiring. Is it the thing itself, or having to think about it all day?",
  "Makes sense. Is there one small part you could put down until tomorrow?",
  "Thanks for telling me. That is the end of the script. A real chat would close itself after fifteen minutes.",
];
const line = (i: number): Message => ({ id: -(i * 2 + 1), handle: "Scripted buddy", body: LINES[i], contentNote: null, createdAt: new Date().toISOString(), mine: false });

export function Buddy({ cooldown }: { cooldown: Cooldown }) {
  const [s, setS] = useState<State | null>(null);
  const [script, setScript] = useState<Message[] | null>(null);
  const [offer, setOffer] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const [minutes, setMinutes] = useState(15);
  const last = useRef("idle");
  const { toast } = useShell();

  useEffect(() => {
    let live = true;
    const load = () =>
      peerApi<State>("/api/buddy").then(
        (d) => {
          if (!live) return;
          if (d.state === "idle" && last.current === "waiting") setMsg("Nobody was free this time. That happens a lot between classes. You can try again whenever you like.");
          if (d.state === "idle" && last.current === "paired") setMsg("The chat has ended and its messages are deleted.");
          if (d.state === "paired") setMinutes(Math.max(1, Math.ceil((new Date(d.expiresAt).getTime() - Date.now()) / 60_000)));
          last.current = d.state;
          setS(d);
        },
        (e) => live && setMsg(errText(e)),
      );
    load();
    const t = setInterval(load, 4000);
    return () => { live = false; clearInterval(t); };
  }, [tick]);

  const waiting = s?.state === "waiting";
  useEffect(() => {
    if (!waiting) return;
    const t = setTimeout(() => setOffer(true), 7000);
    return () => { clearTimeout(t); setOffer(false); };
  }, [waiting]);

  async function find(mood: string) {
    setBusy(true);
    setMsg("");
    try { await peerApi("/api/buddy", "POST", { mood }); setTick((t) => t + 1); } catch (e) { setMsg(errText(e)); }
    setBusy(false);
  }
  async function end(note?: string) {
    last.current = "idle";
    try { await peerApi("/api/buddy", "DELETE"); if (note) setMsg(note); } catch (e) { setMsg(errText(e)); }
    setTick((t) => t + 1);
  }

  if (script)
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-2 bg-terra-100 px-4 py-2 text-terra-800 sm:px-6"><span className="font-semibold">Scripted example. Nobody is reading this.</span><button className="btn-text" onClick={() => setScript(null)}>End example</button></div>
        <Scroller count={script.length}><ul className="space-y-6">{script.map((m) => <MessageItem key={m.id} m={m} local />)}</ul></Scroller>
        {script.length < LINES.length * 2 - 1 ? (
          <Composer
            draftKey="cc.draft.buddy"
            you="Example"
            cooldown={[0, () => {}]}
            send={async (body) => {
              const n = Math.ceil(script.length / 2);
              setScript([...script, { id: -(n * 2), handle: "Example", body, contentNote: null, createdAt: new Date().toISOString(), mine: true }]);
              setTimeout(() => setScript((p) => p && [...p, line(n)]), 1200);
              return { status: "visible", cooldown: 0 };
            }}
            onSent={() => {}}
          />
        ) : <div className="border-t border-line p-4 sm:px-6"><button className="btn btn-primary" onClick={() => setScript(null)}>Finish</button></div>}
      </>
    );

  if (s?.state === "paired")
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-100 px-4 py-2 sm:px-6">
          <span>With <strong>{s.buddy}</strong>, about {minutes} min left</span>
          <button className="btn-text" onClick={() => end("You ended the chat. Its messages are deleted.")}>End chat</button>
        </div>
        <Scroller count={s.messages.length}>
          {!s.messages.length && <p className="text-slate-700">You are both here. Either of you can start.</p>}
          <ul className="space-y-6">
            {s.messages.map((m) => <MessageItem key={m.id} m={m} onBlock={() => { end("You blocked this buddy and the chat has ended."); toast("Blocked. They only see that the chat ended."); }} />)}
          </ul>
        </Scroller>
        <Composer draftKey="cc.draft.buddy" you={s.you} cooldown={cooldown} send={(body) => peerApi("/api/buddy", "POST", { body })} onSent={() => setTick((t) => t + 1)} />
      </>
    );

  return (
    <div className="flex-1 overflow-y-auto px-4 py-8 sm:px-10">
      <div className="mx-auto max-w-lg">
        {msg && <div className="mb-6"><Notice tone="slate">{msg}</Notice></div>}
        {waiting ? (
          <>
            <h2 className="text-2xl font-bold">Looking for someone</h2>
            <p className="mt-2 text-slate-700">We&apos;ll keep looking for two minutes. You can stop at any time.</p>
            <button className="btn btn-line mt-5" onClick={() => end()}>Stop looking</button>
            {offer && (
              <div className="arrive mt-8 border-t border-line pt-6">
                <p className="text-slate-700">Nobody is free yet. While you wait, you can see how a chat works with a scripted example. It is not a person.</p>
                <button className="btn btn-line mt-3" onClick={() => { end(); setScript([line(0)]); }}>Try the scripted example</button>
              </div>
            )}
          </>
        ) : (
          <>
            <h2 className="text-2xl font-bold">How are you arriving?</h2>
            <p className="mt-2 text-slate-700">Pick the closest word. We pair you with whoever is waiting, and your buddy is another student, not a counsellor.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {MOODS.map((m) => <button key={m} disabled={busy || !s} className="btn btn-line" onClick={() => find(m)}>{m}</button>)}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
