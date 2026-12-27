"use client";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useShell } from "@/components/shell";
import { Dialog, Notice, PrivacyBadge, Veil } from "@/components/ui";
import { errText, peerApi, useLocal, usePrefs, useVault } from "@/lib/client";
import { CATEGORIES, categoryLabel, CONTENT_NOTES, type Story } from "@/lib/content";
import { hasDistressCue } from "@/lib/safety";
import { FeedMuted } from "../rooms/thread";

type Data = { stories: Story[]; mine: Story[] };
const STATUS: Record<string, string> = { pending: "Pending review before publishing", published: "Published", hidden: "Not published" };

export function StoriesView() {
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState("");
  const [tick, setTick] = useState(0);
  const [cat, setCat] = useState("all");
  const [avoid, setAvoid] = useState("");
  const [saved, setSaved] = useState(false);
  const [share, setShare] = useState(false);
  const [vault, setVault] = useVault();
  const [prefs] = usePrefs();
  const { toast, openControls } = useShell();

  useEffect(() => {
    let live = true;
    peerApi<Data>("/api/stories").then((d) => { if (live) { setData(d); setErr(""); } }, (e) => live && setErr(errText(e)));
    return () => { live = false; };
  }, [tick]);

  const list = (saved ? vault : data?.stories ?? []).filter((s) => (cat === "all" || s.category === cat) && (!avoid || !s.triggers.includes(avoid)));
  const toggle = (s: Story) => {
    const has = vault.some((v) => v.id === s.id);
    setVault(has ? vault.filter((v) => v.id !== s.id) : [s, ...vault]);
    toast(has ? "Removed from this device" : "Saved on this device only");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-bold sm:text-5xl">Things that went wrong, and what came next</h1>
          <p className="mt-4 text-lg text-slate-700">Written by students, without names. Every story is read by a moderator before it appears.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShare(true)}>Share a story</button>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2 border-y border-line py-3">
        <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
          {[{ id: "all", label: "All" }, ...CATEGORIES].map((c) => <button key={c.id} className="chip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</button>)}
        </div>
        <select aria-label="Leave out a sensitive topic" value={avoid} onChange={(e) => setAvoid(e.target.value)} className="min-h-10 rounded-ctl border border-[#8b958f] bg-paper px-3 lg:ml-auto">
          <option value="">Leave nothing out</option>
          {CONTENT_NOTES.map((n) => <option key={n} value={n}>Leave out: {n.toLowerCase()}</option>)}
        </select>
        <button className="chip inline-flex items-center gap-2" aria-pressed={saved} onClick={() => setSaved(!saved)}><Bookmark size={15} aria-hidden /> Saved ({vault.length})</button>
        <PrivacyBadge kind={saved ? "local" : "shared"} />
      </div>

      {!!data?.mine.length && !saved && (
        <section className="mt-6 rounded-panel bg-slate-100 p-5" aria-label="Stories you sent">
          <h2 className="text-lg font-bold">Stories you sent from this tab</h2>
          <ul className="mt-2 divide-y divide-slate-200">
            {data.mine.map((s) => <li key={s.id} className="flex flex-wrap justify-between gap-x-4 py-2"><span>{s.title}</span><span className="font-semibold text-slate-700">{STATUS[s.status]}</span></li>)}
          </ul>
          <button className="btn-text" onClick={() => setTick((t) => t + 1)}>Check again</button>
        </section>
      )}

      {err && <div className="mt-6"><Notice tone="terra">{err}</Notice></div>}
      {prefs.hideFeeds && !saved ? (
        <FeedMuted onOpen={openControls} />
      ) : (
        <>
          {!data && !err && !saved && <p className="mt-8 text-slate-600">Opening the stories</p>}
          {(data || saved) && !list.length && (
            <div className="py-16 text-center">
              <h2 className="text-xl font-bold">{saved && !vault.length ? "You have not saved any stories" : "No stories match"}</h2>
              <p className="mt-2 text-slate-700">{saved && !vault.length ? "Saved stories are kept on this device, so you can read them without a connection to us." : "Try another category, or leave less out."}</p>
              <button className="btn btn-line mt-4" onClick={() => { setSaved(false); setCat("all"); setAvoid(""); }}>Show all stories</button>
            </div>
          )}
          <div className="mt-8 gap-5 sm:columns-2 lg:columns-3">
            {list.map((s) => {
              const has = vault.some((v) => v.id === s.id);
              return (
                <article key={s.id} className="panel arrive mb-5 break-inside-avoid p-6 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-600">{categoryLabel(s.category)}</span>
                    <button onClick={() => toggle(s)} aria-pressed={has} aria-label={`Save "${s.title}" on this device`} className="-mr-2 grid size-11 place-items-center rounded-ctl text-sage-600 hover:bg-sage-100">
                      {has ? <BookmarkCheck size={21} aria-hidden /> : <Bookmark size={21} aria-hidden />}
                    </button>
                  </div>
                  <h2 className="mb-3 text-xl leading-snug font-bold">{s.title}</h2>
                  <Veil notes={s.triggers}><p className="voice whitespace-pre-wrap">{s.setback}</p></Veil>
                  <div className="mt-5 rounded-ctl bg-sage-100 p-4 text-sage-800"><h3 className="text-sm font-bold">What helped</h3><p className="voice mt-1 whitespace-pre-wrap">{s.takeaway}</p></div>
                </article>
              );
            })}
          </div>
        </>
      )}
      <ShareDialog open={share} onClose={() => setShare(false)} onSent={() => setTick((t) => t + 1)} />
    </div>
  );
}

type Draft = { title: string; setback: string; takeaway: string; category: string; triggers: string[] };
const EMPTY: Draft = { title: "", setback: "", takeaway: "", category: "", triggers: [] };

function ShareDialog({ open, onClose, onSent }: { open: boolean; onClose: () => void; onSent: () => void }) {
  const [d, setD] = useLocal<Draft>("cc.draft.story", EMPTY);
  const [state, setState] = useState<"edit" | "busy" | "done">("edit");
  const [err, setErr] = useState("");
  const [asked, setAsked] = useState(false);
  const { openCrisis } = useShell();
  const up = (p: Partial<Draft>) => setD({ ...d, ...p });
  const close = () => { onClose(); if (state === "done") setState("edit"); };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!asked && hasDistressCue(`${d.title} ${d.setback} ${d.takeaway}`)) { setAsked(true); openCrisis("cue"); return; }
    setState("busy");
    setErr("");
    try {
      await peerApi("/api/stories", "POST", d);
      setD(null);
      setAsked(false);
      setState("done");
      onSent();
    } catch (x) { setErr(errText(x)); setState("edit"); }
  }

  return (
    <Dialog open={open} onClose={close} title={state === "done" ? "Pending review before publishing" : "Share a story"}>
      {state === "done" ? (
        <>
          <p className="text-slate-700">Thank you for writing it down. Nobody else can see it yet.</p>
          <ol className="mt-5 space-y-4 border-l-2 border-sage-200 pl-5">
            <li><strong>Sent</strong><br />Contact details removed, no name attached.</li>
            <li className="text-terra-800"><strong>Waiting for a moderator</strong><br />They check for names, blame and risk. They don&apos;t judge the writing.</li>
            <li className="text-slate-600"><strong>Published</strong><br />It joins the wall. You can follow the status from this tab.</li>
          </ol>
          <button className="btn btn-primary mt-6" onClick={close}>Back to stories</button>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <p className="flex flex-wrap items-center gap-2 text-sm text-slate-600"><PrivacyBadge kind="local" /> while you write, <PrivacyBadge kind="shared" /> once you submit.</p>
          <label className="block font-semibold">Title<input className="field mt-1 font-normal" required maxLength={90} value={d.title} onChange={(e) => up({ title: e.target.value })} /></label>
          <label className="block font-semibold">What went wrong<textarea className="field voice mt-1 font-normal" rows={4} required maxLength={900} value={d.setback} onChange={(e) => up({ setback: e.target.value })} /></label>
          <label className="block font-semibold">What helped, even a little<textarea className="field voice mt-1 font-normal" rows={3} required maxLength={600} value={d.takeaway} onChange={(e) => up({ takeaway: e.target.value })} /></label>
          <label className="block font-semibold">Category
            <select className="field mt-1 font-normal" required value={d.category} onChange={(e) => up({ category: e.target.value })}><option value="">Choose one</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
          </label>
          <fieldset>
            <legend className="mb-2 font-semibold">Warn readers about</legend>
            <div className="flex flex-wrap gap-2">{CONTENT_NOTES.map((n) => <button type="button" key={n} className="chip" aria-pressed={d.triggers.includes(n)} onClick={() => up({ triggers: d.triggers.includes(n) ? d.triggers.filter((t) => t !== n) : [...d.triggers, n] })}>{n}</button>)}</div>
          </fieldset>
          {err && <p role="alert" className="text-terra-800">{err}</p>}
          <button className="btn btn-primary w-full" disabled={state === "busy"}>{state === "busy" ? "Sending" : "Submit for review"}</button>
        </form>
      )}
    </Dialog>
  );
}
