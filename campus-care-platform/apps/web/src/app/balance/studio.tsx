"use client";
import { Plus } from "lucide-react";
import { useRef, useState, type FormEvent, type PointerEvent } from "react";
import { Dialog, Notice, PrivacyBadge } from "@/components/ui";
import { clearLocal, useLocal, useMounted, usePrefs } from "@/lib/client";
import { Capsules } from "./capsules";
import { Nudges } from "./nudges";
import { Signals } from "./signals";
import { VoiceBox } from "./voice-box";

type Kind = "academics" | "social" | "recovery";
type Energy = "low" | "steady" | "high";
type Effort = "full" | "some" | "let-go";
type Block = { id: string; day: number; kind: Kind; title: string; start: number; hours: number; energy: Energy; effort?: Effort };
type Plan = { blocks: Block[]; stop: number };

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const KINDS: { id: Kind; label: string; c: string }[] = [
  { id: "academics", label: "Academics", c: "bg-slate-200" },
  { id: "social", label: "Social", c: "bg-terra-100" },
  { id: "recovery", label: "Recovery", c: "bg-sage-200" },
];
const ENERGY: Record<Energy, string> = { low: "Low energy", steady: "Steady energy", high: "High energy" };
const EFFORT: Record<Effort, string> = { full: "Showed up", some: "Did some of it", "let-go": "Let it go" };
const FROM = 6, TO = 24, PX = 46;

export const clock = (t: number) => {
  const h = Math.floor(t) % 24, m = t % 1 ? "30" : "00";
  return `${h % 12 || 12}:${m} ${h < 12 ? "am" : "pm"}`;
};

/** Shown until someone makes the plan their own. Not written to storage. */
const day = (d: number, rows: [Kind, string, number, number, Energy, Effort?][]): Block[] =>
  rows.map(([kind, title, start, hours, energy, effort], i) => ({ id: `ex-${d}-${i}`, day: d, kind, title, start, hours, energy, effort }));
const EXAMPLE: Plan = {
  stop: 21.5,
  blocks: DAYS.flatMap((_, d) =>
    d < 5
      ? day(d, [
          ["recovery", "Slow breakfast", 8, 0.5, "low", d < 3 ? "full" : undefined],
          ["academics", "Lectures", 9, 4, "steady", d < 3 ? "full" : undefined],
          ["social", "Lunch with Isha", 13, 1, "low", d < 2 ? "full" : undefined],
          ["academics", d % 2 ? "Lab record" : "Signals revision", 15, 2, "high", d === 0 ? "full" : d === 1 ? "some" : d === 2 ? "let-go" : undefined],
          ["recovery", "Walk, no phone", 17.5, 1, "low", d === 1 ? "full" : undefined],
          ["academics", "Problem set", 20, 2, "high", d === 0 ? "some" : undefined],
        ])
      : day(d, [
          ["recovery", "Sleep in", 7, 2.5, "low"],
          ["social", d === 5 ? "Film society" : "Call home", 16, 2, "steady"],
          ["academics", "Plan the week", 19, 1, "low"],
        ]),
  ),
};

export function BalanceStudio() {
  const mounted = useMounted();
  const [plan, setPlan, own] = useLocal<Plan>("cc.plan", EXAMPLE);
  const [reflection, setReflection] = useLocal<string>("cc.reflection", "");
  const [picked, setPicked] = useState<number | null>(null);
  const [edit, setEdit] = useState<Block | null>(null);
  const [clearing, setClearing] = useState<"ask" | "done" | null>(null);
  const [prefs] = usePrefs();
  const today = picked ?? (mounted ? (new Date().getDay() + 6) % 7 : 0);
  const blocks = plan.blocks.filter((b) => b.day === today);
  const late = blocks.filter((b) => b.kind === "academics" && b.start + b.hours > plan.stop && b.effort !== "let-go");
  const blank = (): Block => ({ id: "", day: today, kind: "academics", title: "", start: 10, hours: 1, energy: "steady" });

  function save(b: Block) {
    setPlan((p) => ({ ...p, blocks: b.id ? p.blocks.map((x) => (x.id === b.id ? b : x)) : [...p.blocks, { ...b, id: crypto.randomUUID?.() ?? String(Date.now()) }] }));
    setEdit(null);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-bold sm:text-5xl">Plan the day, then let it end</h1>
          <p className="mt-4 text-lg text-slate-700">Match blocks to the energy you have, and set the hour when work stops.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3"><PrivacyBadge kind="local" /><button className="btn btn-line" onClick={() => setClearing("ask")}>Clear local data</button></div>
      </div>

      {clearing === "ask" && (
        <div role="alertdialog" aria-label="Clear local data" className="arrive mt-5 flex flex-wrap items-center gap-3 rounded-ctl bg-terra-100 px-4 py-3 text-terra-800">
          <span className="mr-auto">This deletes your plan, notes and reflection from this browser. We hold no copy.</span>
          <button className="btn btn-crisis" onClick={() => { ["cc.plan", "cc.capsules", "cc.draft.capsule", "cc.reflection"].forEach(clearLocal); setClearing("done"); }}>Clear it</button>
          <button className="btn btn-line" onClick={() => setClearing(null)}>Keep it</button>
        </div>
      )}
      {clearing === "done" && <div className="mt-5"><Notice><strong>Local vault cleared.</strong> Your plan, notes and reflection are gone from this device. The plan below is the example again.</Notice></div>}

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <section aria-label="Day plan" className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="group" aria-label="Day" className="flex flex-wrap gap-1.5">
              {DAYS.map((d, i) => <button key={d} className="chip px-3" aria-pressed={i === today} onClick={() => setPicked(i)}>{d}</button>)}
            </div>
            <button className="btn btn-primary" onClick={() => setEdit(blank())}><Plus size={18} aria-hidden /> Add a block</button>
          </div>
          {!own && (
            <p className="mt-4 flex flex-wrap items-center gap-x-4 text-slate-700">This is an example plan. Change anything to make it yours. <button className="btn-text" onClick={() => setPlan({ blocks: [], stop: EXAMPLE.stop })}>Start with a blank week</button></p>
          )}
          <Timeline blocks={blocks} stop={plan.stop} onStop={(stop) => setPlan((p) => ({ ...p, stop }))} onOpen={setEdit} />
        </section>

        <aside className="space-y-6 lg:pt-14">
          <div>
            <h2 className="text-xl font-bold">Hard stop at {clock(plan.stop)}</h2>
            <p className="mt-1 text-slate-700">Drag the line, or use this slider.</p>
            <input type="range" aria-label="Hard stop time" aria-valuetext={clock(plan.stop)} min={16} max={TO - 0.5} step={0.5} value={plan.stop} onChange={(e) => setPlan((p) => ({ ...p, stop: Number(e.target.value) }))} className="mt-3 h-8 w-full accent-terra-600" />
          </div>
          {!prefs.pausePrompts && prefs.nudgeHardStop !== false && late.length > 0 && (
            <div className="rounded-panel bg-terra-100 p-4 text-terra-800">
              <p><strong>{late[0].title}</strong> runs past your stop. It can end there, or wait for another day.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {late[0].start < plan.stop && <button className="btn btn-line" onClick={() => save({ ...late[0], hours: plan.stop - late[0].start })}>End it at {clock(plan.stop)}</button>}
                <button className="btn btn-line" onClick={() => save({ ...late[0], effort: "let-go" })}>Let it go</button>
              </div>
            </div>
          )}
          <div>
            <h2 className="text-xl font-bold">This day holds</h2>
            <dl className="mt-2 divide-y divide-line border-y border-line">
              {KINDS.map((k) => (
                <div key={k.id} className="flex items-center gap-3 py-2.5"><span aria-hidden className={`size-4 rounded ${k.c}`} /><dt>{k.label}</dt><dd className="ml-auto font-semibold tabular-nums">{blocks.filter((b) => b.kind === k.id && b.effort !== "let-go").reduce((n, b) => n + b.hours, 0)} hr</dd></div>
              ))}
            </dl>
          </div>
        </aside>
      </div>

      <Recap plan={plan} reflection={reflection} onReflect={(v) => setReflection(v || null)} onReset={() => setPlan((p) => ({ ...p, blocks: p.blocks.map((b) => ({ ...b, effort: undefined })) }))} />
      <Signals />
      <Nudges />
      <Capsules />
      <VoiceBox />
      <Dialog open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Change this block" : "Add a block"}>
        {edit && <BlockForm block={edit} others={plan.blocks} onSave={save} onDelete={() => { setPlan((p) => ({ ...p, blocks: p.blocks.filter((b) => b.id !== edit.id) })); setEdit(null); }} />}
      </Dialog>
    </div>
  );
}

function Timeline({ blocks, stop, onStop, onOpen }: { blocks: Block[]; stop: number; onStop: (n: number) => void; onOpen: (b: Block) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const clamp = (n: number) => Math.min(TO - 0.5, Math.max(16, Math.round(n * 2) / 2));
  function drag(e: PointerEvent) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || !box.current) return;
    const next = clamp(FROM + (e.clientY - box.current.getBoundingClientRect().top) / PX);
    if (next !== stop) onStop(next);
  }
  return (
    <div className="panel mt-4 overflow-hidden">
      <div className="grid grid-cols-[3.4rem_repeat(3,minmax(0,1fr))] border-b border-line text-sm font-semibold sm:text-base">
        <span />{KINDS.map((k) => <span key={k.id} className="px-2 py-2.5">{k.label}</span>)}
      </div>
      <div ref={box} className="relative" style={{ height: (TO - FROM) * PX }}>
        {Array.from({ length: TO - FROM }, (_, i) => (
          <div key={i} className="absolute inset-x-0 border-t border-line/70 first:border-0" style={{ top: i * PX }}><span className="absolute top-1 left-2 text-xs text-slate-600 tabular-nums">{clock(FROM + i).replace(":00", "")}</span></div>
        ))}
        <div className="absolute inset-x-0 bottom-0 bg-sage-100" style={{ top: (stop - FROM) * PX }}>
          {TO - stop >= 1.5 && <p className="absolute bottom-2 left-[3.9rem] text-sm font-medium text-sage-800">Nothing is owed after this line.</p>}
        </div>
        <div className="absolute inset-y-0 right-0 left-[3.4rem] grid grid-cols-3">
          {KINDS.map((k) => (
            <div key={k.id} className="relative border-l border-line/70">
              {blocks.filter((b) => b.kind === k.id).map((b) => (
                <button
                  key={b.id}
                  onClick={() => onOpen(b)}
                  style={{ top: (b.start - FROM) * PX + 2, height: b.hours * PX - 4 }}
                  className={`absolute inset-x-1 flex flex-col overflow-hidden rounded-[7px] px-1.5 text-left leading-tight hover:ring-2 hover:ring-slate-600 sm:px-2.5 ${b.hours < 1 ? "justify-center" : "py-1.5"} ${k.c} ${b.effort === "let-go" ? "line-through opacity-75" : ""}`}
                  aria-label={`${b.title}, ${clock(b.start)} to ${clock(b.start + b.hours)}, ${ENERGY[b.energy]}${b.effort ? `, ${EFFORT[b.effort]}` : ""}`}
                >
                  <span className="block truncate text-[0.82rem] font-semibold sm:text-[0.95rem]">{b.title}</span>
                  {b.hours >= 1 && <span className="block truncate text-xs text-slate-700">{ENERGY[b.energy]}</span>}
                  {b.hours >= 1.5 && b.effort && <span className="mt-1 block truncate text-xs font-semibold text-sage-800">{EFFORT[b.effort]}</span>}
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-x-0 h-[3px] bg-terra-600" style={{ top: (stop - FROM) * PX - 1 }}>
          <button
            role="slider"
            aria-label="Hard stop line"
            aria-orientation="vertical"
            aria-valuemin={16}
            aria-valuemax={TO - 0.5}
            aria-valuenow={stop}
            aria-valuetext={clock(stop)}
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={drag}
            onKeyDown={(e) => {
              const d = { ArrowUp: -0.5, ArrowLeft: -0.5, ArrowDown: 0.5, ArrowRight: 0.5 }[e.key];
              if (d) { e.preventDefault(); onStop(clamp(stop + d)); }
            }}
            className="pointer-events-auto absolute right-2 -translate-y-1/2 cursor-ns-resize touch-none rounded-full bg-terra-600 px-3.5 py-2 text-sm font-bold text-white"
          >
            Hard stop {clock(stop)}
          </button>
        </div>
      </div>
    </div>
  );
}

function BlockForm({ block, others, onSave, onDelete }: { block: Block; others: Block[]; onSave: (b: Block) => void; onDelete: () => void }) {
  const [b, setB] = useState(block);
  const [err, setErr] = useState("");
  const up = (p: Partial<Block>) => { setB({ ...b, ...p }); setErr(""); };
  function submit(e: FormEvent) {
    e.preventDefault();
    if (b.start + b.hours > TO) return setErr("That runs past midnight. Try an earlier start or fewer hours.");
    const clash = others.find((o) => o.id !== b.id && o.day === b.day && o.kind === b.kind && o.start < b.start + b.hours && b.start < o.start + o.hours);
    if (clash) return setErr(`That overlaps with ${clash.title}. Try a different time.`);
    onSave({ ...b, title: b.title.trim() || KINDS.find((k) => k.id === b.kind)!.label });
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <label className="block font-semibold">What is it?<input className="field mt-1 font-normal" maxLength={40} value={b.title} onChange={(e) => up({ title: e.target.value })} /></label>
      <Choice label="Kind" value={b.kind} options={KINDS.map((k) => [k.id, k.label])} onPick={(kind) => up({ kind })} />
      <Choice label="Energy it takes" value={b.energy} options={[["low", "Low"], ["steady", "Steady"], ["high", "High"]]} onPick={(energy) => up({ energy })} />
      <div className="grid grid-cols-2 gap-3">
        <label className="font-semibold">Starts<select className="field mt-1 font-normal" value={b.start} onChange={(e) => up({ start: Number(e.target.value) })}>{Array.from({ length: (TO - FROM) * 2 }, (_, i) => FROM + i / 2).map((t) => <option key={t} value={t}>{clock(t)}</option>)}</select></label>
        <label className="font-semibold">Lasts<select className="field mt-1 font-normal" value={b.hours} onChange={(e) => up({ hours: Number(e.target.value) })}>{Array.from({ length: 12 }, (_, i) => (i + 1) / 2).map((t) => <option key={t} value={t}>{t === 1 ? "1 hour" : `${t} hours`}</option>)}</select></label>
      </div>
      {b.id && <Choice label="How did it go?" value={b.effort} options={Object.entries(EFFORT) as [Effort, string][]} onPick={(effort) => up({ effort: b.effort === effort ? undefined : effort })} />}
      {err && <p role="alert" className="text-terra-800">{err}</p>}
      <div className="flex items-center gap-4"><button className="btn btn-primary">{b.id ? "Save changes" : "Add to plan"}</button>{b.id && <button type="button" className="btn-text" onClick={onDelete}>Remove block</button>}</div>
    </form>
  );
}

function Choice<T extends string>({ label, value, options, onPick }: { label: string; value?: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <fieldset><legend className="mb-1.5 font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">{options.map(([v, l]) => <button type="button" key={v} className="chip" aria-pressed={value === v} onClick={() => onPick(v)}>{l}</button>)}</div>
    </fieldset>
  );
}

function Recap({ plan, reflection, onReflect, onReset }: { plan: Plan; reflection: string; onReflect: (v: string) => void; onReset: () => void }) {
  const n = (e: Effort) => plan.blocks.filter((b) => b.effort === e).length;
  const tried = n("full") + n("some"), rest = plan.blocks.filter((b) => b.kind === "recovery" && b.effort && b.effort !== "let-go").length;
  return (
    <section className="mt-16 grid gap-8 rounded-panel bg-sage-100 p-6 sm:p-9 lg:grid-cols-2" aria-labelledby="recap">
      <div>
        <h2 id="recap" className="text-3xl font-bold">What you put in this week</h2>
        <p className="mt-3 text-lg text-sage-800">
          {tried || n("let-go") ? (
            <>You showed up {tried === 1 ? "once" : `${tried} times`}{n("some") > 0 && `, including ${n("some")} where you did part of it`}.{rest > 0 && ` ${rest} of those ${rest === 1 ? "was" : "were"} rest.`}{n("let-go") > 0 && ` You also let ${n("let-go")} go, which is a decision too.`}</>
          ) : "Open any block and say how it went. Marks, ranks and results are left out on purpose."}
        </p>
        <div className="mt-6 space-y-4">
          {KINDS.map((k) => {
            const all = plan.blocks.filter((b) => b.kind === k.id).sort((a, b) => a.day - b.day || a.start - b.start);
            return (
              <div key={k.id} className="grid grid-cols-[6rem_1fr] items-start gap-3">
                <span className="font-semibold">{k.label}</span>
                <ul className="flex flex-wrap gap-1.5">
                  {all.length ? all.map((b) => <li key={b.id} title={`${DAYS[b.day]}: ${b.title}${b.effort ? `, ${EFFORT[b.effort].toLowerCase()}` : ""}`} className={`size-5 rounded-[5px] border-2 border-sage-600 ${b.effort === "full" ? "bg-sage-600" : b.effort === "some" ? "bg-[linear-gradient(to_top,var(--color-sage-600)_50%,transparent_50%)]" : b.effort === "let-go" ? "border-dashed" : "border-sage-200"}`}><span className="sr-only">{b.title}: {b.effort ? EFFORT[b.effort] : "open"}</span></li>) : <li className="text-slate-700">Nothing planned</li>}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-sm text-slate-700">Solid: showed up. Half: did some. Dashed: let go. Pale: still open.</p>
        {(tried > 0 || n("let-go") > 0) && <button className="btn-text mt-2" onClick={onReset}>Start a new week with the same blocks</button>}
      </div>
      <label className="flex flex-col font-semibold">One thing that took effort and has no result yet
        <textarea className="field voice mt-2 min-h-40 flex-1 font-normal" maxLength={800} value={reflection} onChange={(e) => onReflect(e.target.value)} />
        <span className="mt-2 text-sm font-normal text-slate-700">Saved on this device as you type.</span>
      </label>
    </section>
  );
}
