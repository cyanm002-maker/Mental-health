"use client";
import { Copy, LogOut, Menu, Phone, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { clearAllAudio } from "@/lib/audioStore";
import { clearLocal, copyText, errText, forgetAnon, quickExit, roleApi, setStaffToken, THEME_OPTIONS, useHasAnon, useLocal, useLocalKeys, useMounted, usePrefs, useRoleToken, useStaffUser } from "@/lib/client";
import { HELPLINE } from "@/lib/content";
import { ArchitectureDialog } from "./architecture";
import { Dialog, Notice, PrivacyBadge, Switch } from "./ui";

type Ctx = { openCrisis: (reason?: "cue") => void; openControls: () => void; toast: (m: string) => void };
const ShellCtx = createContext<Ctx>({ openCrisis() {}, openControls() {}, toast() {} });
export const useShell = () => useContext(ShellCtx);

const NAV = [
  ["/rooms", "Rooms"],
  ["/stories", "Stories"],
  ["/balance", "Balance"],
  ["/resources", "Resources"],
] as const;
const MORE = [
  ["/q/library", "Library QR entry"],
  ["/q/canteen", "Canteen QR entry"],
  ["/login", "Login"],
  ["/mod", "Moderator console"],
] as const;

export function Shell({ children }: { children: ReactNode }) {
  const [crisis, setCrisis] = useState<false | "manual" | "cue">(false);
  const [controls, setControls] = useState(false);
  const [arch, setArch] = useState(false);
  const [msg, setMsg] = useState("");
  const [prefs] = usePrefs();
  const toastRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const theme = prefs.theme ?? "sage";
    if (theme === "sage") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }, [prefs.theme]);

  // Shown as a popover so it sits above an open dialog too.
  const toast = useCallback((m: string) => {
    setMsg(m);
    const el = toastRef.current;
    if (el?.matches(":popover-open")) el.hidePopover();
    el?.showPopover();
    clearTimeout(timer.current);
    timer.current = setTimeout(() => el?.matches(":popover-open") && el.hidePopover(), 3500);
  }, []);
  const openCrisis = useCallback((reason?: "cue") => setCrisis(reason ?? "manual"), []);
  const openControls = useCallback(() => setControls(true), []);

  return (
    <ShellCtx value={{ openCrisis, openControls, toast }}>
      <a href="#main" className="btn btn-primary fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0">Skip to content</a>
      <div className="flex min-h-dvh flex-col">
        <Header onControls={openControls} />
        <main id="main" className="flex-1">{children}</main>
        <Footer onArch={() => setArch(true)} />
        <SupportBar onHelp={() => openCrisis()} />
      </div>
      <Controls open={controls} onClose={() => setControls(false)} />
      <Crisis state={crisis} onClose={() => setCrisis(false)} />
      <ArchitectureDialog open={arch} onClose={() => setArch(false)} />
      <div
        ref={toastRef}
        popover="manual"
        role="status"
        className="inset-auto bottom-24 left-1/2 m-0 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-ctl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg"
      >
        {msg}
      </div>
    </ShellCtx>
  );
}

function Header({ onControls }: { onControls: () => void }) {
  const path = usePathname();
  const router = useRouter();
  const hasRole = useRoleToken();
  const staffUser = useStaffUser();
  const [menuAt, setMenuAt] = useState<string | null>(null);
  const menu = menuAt === path;
  // Peer spaces carry no trace of accounts, not even a login link.
  const peer = /^\/(rooms|stories|q)(\/|$)/.test(path);
  const cur = (href: string) => (path === href ? ("page" as const) : undefined);
  async function handleLogout() {
    await roleApi("/api/auth/session", "DELETE").catch(() => {});
    setStaffToken(null);
    setMenuAt(null);
    router.push("/login");
  }
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-1 px-4 sm:px-6">
        <Link href="/" className="mr-auto rounded-ctl text-xl font-bold tracking-tight text-sage-800 lg:mr-8">CampusCare</Link>
        <nav aria-label="Main" className="mr-auto hidden items-center gap-1 lg:flex">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} aria-current={cur(href)} className="flex min-h-11 items-center rounded-ctl px-3 font-medium text-slate-700 hover:bg-sage-100 aria-[current=page]:bg-sage-200 aria-[current=page]:text-sage-800">
              {label}
            </Link>
          ))}
        </nav>
        {!peer && !hasRole && (
          <Link href="/login" aria-current={cur("/login")} className="hidden min-h-11 items-center rounded-ctl px-3 font-medium text-slate-700 hover:bg-sage-100 lg:flex">Login</Link>
        )}
        {!peer && hasRole && (
          <>
            <Link href="/dashboard" aria-current={cur("/dashboard")} className="hidden min-h-11 items-center rounded-ctl px-3 font-semibold text-sage-800 hover:bg-sage-100 aria-[current=page]:bg-sage-200 lg:flex">
              {staffUser?.name ? staffUser.name.split("@")[0] : "Dashboard"}
            </Link>
            <button onClick={handleLogout} className="hidden min-h-11 items-center rounded-ctl px-3 font-medium text-slate-700 hover:bg-sage-100 lg:flex">
              Log out
            </button>
          </>
        )}
        <button onClick={onControls} className="flex min-h-11 items-center gap-2 rounded-ctl px-3 font-medium text-slate-700 hover:bg-sage-100">
          <SlidersHorizontal size={18} aria-hidden /> <span className="max-sm:sr-only">Privacy controls</span>
        </button>
        <button onClick={quickExit} title="Leaves for Wikipedia and ends your session" className="flex min-h-11 items-center gap-2 rounded-ctl border border-terra-600 px-3 font-semibold text-terra-800 hover:bg-terra-100">
          <LogOut size={17} aria-hidden /> Quick exit
        </button>
        <button onClick={() => setMenuAt(menu ? null : path)} aria-expanded={menu} aria-label="Menu" className="grid size-11 place-items-center rounded-ctl hover:bg-sage-100 lg:hidden">
          {menu ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
        </button>
      </div>
      {menu && (
        <nav aria-label="All pages" className="absolute inset-x-0 top-full grid gap-x-4 border-b border-line bg-canvas px-4 py-3 shadow-lg sm:grid-cols-2 lg:hidden">
          {[
            ...NAV,
            ...MORE.filter(([h]) => (!peer || h.startsWith("/q")) && !(hasRole && h === "/login")),
            ...(hasRole && !peer ? [["/dashboard", "Dashboard"] as const] : []),
          ].map(([href, label]) => (
            <Link key={href} href={href} onClick={() => setMenuAt(null)} aria-current={cur(href)} className="flex min-h-12 items-center rounded-ctl px-3 text-lg font-medium aria-[current=page]:bg-sage-200">
              {label}
            </Link>
          ))}
          {hasRole && !peer && (
            <button onClick={handleLogout} className="flex min-h-12 items-center rounded-ctl px-3 text-left text-lg font-medium text-terra-800 hover:bg-terra-100">
              Log out
            </button>
          )}
        </nav>
      )}
    </header>
  );
}

function SupportBar({ onHelp }: { onHelp: () => void }) {
  return (
    <aside aria-label="Support hub" className="sticky bottom-0 z-20 border-t border-slate-700 bg-slate-900 text-white">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2 sm:px-6">
        <p className="mr-auto hidden text-[0.95rem] md:block">
          <strong>Tele-MANAS</strong> is free and answers 24/7, in your language.
        </p>
        <a href={`tel:${HELPLINE.number}`} className="btn flex-1 bg-white px-3 text-slate-900 hover:bg-sage-100 md:flex-none">
          <Phone size={16} aria-hidden /> <span><span className="md:hidden">Tele-MANAS </span><span className="max-md:hidden">Call </span>{HELPLINE.number}</span>
        </a>
        <Link href="/resources" className="btn px-2.5 hover:bg-white/15 sm:px-4"><span><span className="max-sm:hidden">Campus </span><span className="max-sm:capitalize">counsellors</span></span></Link>
        <button onClick={onHelp} className="btn bg-terra-100 px-3 text-terra-800 hover:bg-white">Help now</button>
      </div>
    </aside>
  );
}

function Footer({ onArch }: { onArch: () => void }) {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.3fr_1fr]">
        <div className="max-w-prose text-slate-600">
          <p className="font-semibold text-slate-900">CampusCare is peer support and signposting.</p>
          <p className="mt-1">It is not therapy, diagnosis or an emergency service. In immediate danger, call {HELPLINE.emergency}.</p>
          <p className="mt-3 text-sm">This is a prototype. Seeded conversations, stories and campus contacts are samples.</p>
        </div>
        <nav aria-label="All views" className="grid grid-cols-2 gap-x-6">
          {[["/", "Home"] as const, ...NAV, ...MORE].map(([href, label]) => (
            <Link key={href} href={href} className="btn-text">{label}</Link>
          ))}
          <button onClick={onArch} className="btn-text">Architecture and API</button>
        </nav>
      </div>
    </footer>
  );
}

function Crisis({ state, onClose }: { state: false | "manual" | "cue"; onClose: () => void }) {
  const { toast } = useShell();
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const close = () => {
    setCopied(false);
    onClose();
  };
  return (
    <Dialog open={!!state} onClose={close} tone="crisis" title={state === "cue" ? "That sounds really heavy." : "You can talk to someone now."}>
      <p className="text-lg leading-relaxed">
        {state === "cue"
          ? "Your message has not been sent. Before it goes anywhere, please consider talking to a trained person. You don't need to know what to say."
          : "Trained counsellors answer this line day and night. You don't need to know what to say."}
      </p>
      <a href={`tel:${HELPLINE.number}`} className="btn mt-5 w-full bg-white py-4 text-xl font-bold text-slate-900 hover:bg-sage-100">
        <Phone size={22} aria-hidden /> Call Tele-MANAS {HELPLINE.number}
      </a>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <button
          className="btn border-white hover:bg-white/15"
          onClick={async () => {
            const ok = await copyText(HELPLINE.number);
            setCopied(ok);
            toast(ok ? `Copied ${HELPLINE.number}` : `Copying is blocked here. The number is ${HELPLINE.number}`);
          }}
        >
          <Copy size={17} aria-hidden /> {copied ? "Number copied" : "Copy the number"}
        </button>
        <a href={`tel:${HELPLINE.emergency}`} className="btn border-white hover:bg-white/15">Immediate danger: call {HELPLINE.emergency}</a>
      </div>
      <p className="mt-4 text-[0.95rem] text-slate-200">Free, 24/7. If {HELPLINE.number} does not connect, try {HELPLINE.alt}.</p>
      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-1 border-t border-white/30 pt-4">
        <button className="btn-text" onClick={() => { close(); router.push("/resources"); }}>See campus counsellors</button>
        <button className="btn-text" onClick={close}>Go back to where I was</button>
        <button className="btn-text" onClick={quickExit}>Leave this site</button>
      </div>
    </Dialog>
  );
}

const KEY_NAMES: [string, string][] = [
  ["cc.prefs", "Your choices in this panel"],
  ["cc.draft.", "Unsent draft"],
  ["cc.vault", "Saved stories"],
  ["cc.muted", "People you muted"],
  ["cc.blocked", "People you blocked"],
  ["cc.plan", "Balance plan"],
  ["cc.signals", "Daily signal check-ins and baseline"],
  ["cc.nudges", "Micro-action nudges and 3-day check-in"],
  ["cc.resetKit", "My Reset Kit"],
  ["cc.capsules", "Notes to your future self"],
  ["cc.voiceNotes", "Private voice-note drop box"],
  ["cc.reflection", "Weekly reflection"],
];

const NUDGES_INIT = { snoozedUntil: null as number | null, dismissed: [] as string[], pending: null as unknown };
const SNOOZE_OPTIONS: readonly { label: string; ms: number | null }[] = [
  { label: "Off", ms: null },
  { label: "24 hours", ms: 86_400_000 },
  { label: "3 days", ms: 3 * 86_400_000 },
  { label: "7 days", ms: 7 * 86_400_000 },
];

function Controls({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [prefs, setPrefs] = usePrefs();
  const [nudgeState, setNudgeState] = useLocal("cc.nudges", NUDGES_INIT);
  const stored = useLocalKeys();
  const hasAnon = useHasAnon();
  const [done, setDone] = useState("");
  const [sure, setSure] = useState(false);
  const mounted = useMounted();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(""), 6000);
    return () => clearTimeout(t);
  }, [done]);

  const isSnoozed = mounted && nudgeState.snoozedUntil !== null && nudgeState.snoozedUntil > now;
  const activeSnooze = !isSnoozed
    ? null
    : nudgeState.snoozedUntil! - now <= 25 * 3_600_000
      ? 86_400_000
      : nudgeState.snoozedUntil! - now <= 3.1 * 86_400_000
        ? 3 * 86_400_000
        : 7 * 86_400_000;
  const resumeLabel = isSnoozed
    ? new Date(nudgeState.snoozedUntil!).toLocaleString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

  return (
    <Dialog open={open} onClose={() => { setSure(false); setDone(""); onClose(); }} drawer title="Privacy controls">
      <div className="space-y-7">
        <section className="space-y-3">
          <Switch checked={prefs.pausePrompts} onChange={(v) => setPrefs({ ...prefs, pausePrompts: v })} label="Pause prompts" hint="No conversation starters or planner suggestions." />
          <Switch checked={prefs.hideFeeds} onChange={(v) => setPrefs({ ...prefs, hideFeeds: v })} label="Hide community feeds" hint="Rooms and stories stay quiet until you turn them back on." />
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold">Nudges &amp; snooze</h3>
            <PrivacyBadge kind="local" />
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Snooze nudges">
            {SNOOZE_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                className="chip"
                aria-pressed={activeSnooze === opt.ms}
                onClick={() => {
                  const ts = Date.now();
                  setNow(ts);
                  setNudgeState((prev) => ({
                    ...prev,
                    snoozedUntil: opt.ms === null ? null : ts + opt.ms,
                  }));
                  setDone(opt.ms === null ? "Nudges resumed." : `Nudges snoozed for ${opt.label}.`);
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm text-slate-600">
            {isSnoozed
              ? `Nudges will resume ${resumeLabel}.`
              : "Nudges are active (unless paused above)."}
          </p>
          <div className="mt-4 space-y-2 border-t border-line pt-3">
            <Switch
              checked={prefs.nudgeBaseline !== false}
              onChange={(v) => setPrefs({ ...prefs, nudgeBaseline: v })}
              label="Baseline signals"
              hint="Gentle shift notes below your private baseline graph."
            />
            <Switch
              checked={prefs.nudgeMicro !== false}
              onChange={(v) => setPrefs({ ...prefs, nudgeMicro: v })}
              label="Micro-action nudges"
              hint="Small step cards tied to dipped signals."
            />
            <Switch
              checked={prefs.nudgeHardStop !== false}
              onChange={(v) => setPrefs({ ...prefs, nudgeHardStop: v })}
              label="Hard Stop reminder"
              hint="Note when an academic block runs past your Hard Stop."
            />
          </div>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold">Theme color</h3>
            <PrivacyBadge kind="local" />
          </div>
          <p className="mb-3 text-sm text-slate-600">Pick a calming palette for this browser. Saved only on your device.</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Theme color">
            {THEME_OPTIONS.map((t) => {
              const active = (prefs.theme ?? "sage") === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setPrefs({ ...prefs, theme: t.id });
                    setDone(`Theme changed to ${t.label}.`);
                  }}
                  className="chip inline-flex items-center gap-2"
                >
                  <span
                    aria-hidden
                    className="inline-block size-3.5 rounded-full border border-black/20"
                    style={{ background: t.swatch }}
                  />
                  {t.label}
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between gap-3"><h3 className="text-lg font-bold">On this device</h3><PrivacyBadge kind="local" /></div>
          {stored.length ? (
            <ul className="divide-y divide-line border-y border-line">
              {stored.map((s) => (
                <li key={s.key} className="flex items-baseline justify-between gap-3 py-2 text-[0.95rem]">
                  <span>{KEY_NAMES.find(([k]) => s.key.startsWith(k))?.[1] ?? s.key}<span className="block text-sm text-slate-600">{s.key}</span></span>
                  <span className="shrink-0 text-sm text-slate-600 tabular-nums">{s.size < 1000 ? `${s.size} characters` : `${(s.size / 1000).toFixed(1)}k characters`}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-600">Nothing is saved in this browser right now.</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn btn-line" onClick={() => { const n = clearLocal("cc.draft."); setDone(n ? "Drafts cleared from this device." : "There were no drafts to clear."); }}>Clear drafts</button>
            {sure ? (
              <button className="btn btn-crisis" onClick={() => { clearLocal(); void clearAllAudio().catch(() => {}); setSure(false); setDone("Local vault cleared. Nothing from CampusCare is left in this browser's storage except your current anonymous session."); }}>Yes, clear everything</button>
            ) : (
              <button className="btn btn-line" onClick={() => setSure(true)} disabled={!stored.length}>Clear everything local</button>
            )}
          </div>
          {sure && <p className="mt-2 text-sm text-terra-800">This deletes your plan, notes and saved stories. We hold no copy.</p>}
          {done && <div className="mt-3"><Notice>{done}</Notice></div>}
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between gap-3"><h3 className="text-lg font-bold">On our server</h3><PrivacyBadge kind="shared" /></div>
          <ul className="list-disc space-y-1.5 pl-5 text-[0.95rem] text-slate-700">
            <li>Room messages, with a made-up name that differs in every room</li>
            <li>Stories you submit, held until a moderator approves them</li>
            <li>Reports: the message and the reason, not who sent the report</li>
            <li>A random session code that expires after 12 hours</li>
          </ul>
          <p className="mt-3 text-[0.95rem] text-slate-700">The app does not save your name, email, IP address or device details with anything you post. Emails and phone numbers are removed from posts first.</p>
          <div className="mt-3 rounded-ctl bg-slate-100 p-4">
            <p className="font-semibold">{hasAnon ? "You have an anonymous session in this tab." : "You have no session right now."}</p>
            <p className="mt-1 text-sm text-slate-600">Forgetting it unlinks your posts for good. You won&apos;t be able to track a pending story afterwards.</p>
            {hasAnon && (
              <button className="btn btn-line mt-3" onClick={async () => { try { await forgetAnon(); setDone("Session forgotten. Your posts no longer connect to you."); } catch (e) { setDone(errText(e)); } }}>Forget this session</button>
            )}
          </div>
        </section>
      </div>
    </Dialog>
  );
}
