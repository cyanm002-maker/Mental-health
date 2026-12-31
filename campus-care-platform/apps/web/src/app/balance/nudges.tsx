"use client";
import { BookmarkPlus, Check, Clock, Footprints, HeartHandshake, Moon, PauseCircle, RotateCcw, Sparkles, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Notice, PrivacyBadge } from "@/components/ui";
import { useLocal, useMounted, usePrefs } from "@/lib/client";

type SignalKey = "sleep" | "movement" | "routine";
type Level = 1 | 2 | 3;
type DayLog = Partial<Record<SignalKey, Level>>;

type SignalsState = {
  enabled: Record<SignalKey, boolean>;
  logs: Record<string, DayLog>;
  demo: boolean;
  demoOverrides: Record<string, DayLog>;
};

type PendingCheckin = {
  id: string;
  nudgeId: string;
  signal: SignalKey;
  title: string;
  tip: string;
  startedAt: number;
  dueAt: number;
};

type NudgesState = {
  snoozedUntil: number | null;
  dismissed: string[];
  pending: PendingCheckin | null;
};

type ResetItem = {
  id: string;
  nudgeId: string;
  signal: SignalKey;
  title: string;
  tip: string;
  savedAt: number;
};

type MicroAction = {
  id: string;
  signal: SignalKey;
  title: string;
  body: string;
  tip: string;
  shiftLabel: string;
};

const SIGNALS_INITIAL: SignalsState = {
  enabled: { sleep: true, movement: true, routine: true },
  logs: {},
  demo: false,
  demoOverrides: {},
};

const NUDGES_INITIAL: NudgesState = {
  snoozedUntil: null,
  dismissed: [],
  pending: null,
};

const RESET_KIT_INITIAL: ResetItem[] = [];

const THREE_DAYS_MS = 3 * 86_400_000;
const ONE_DAY_MS = 86_400_000;

// Mirrors the deterministic 14-day sample in signals.tsx without modifying it.
const DEMO_PATTERN: [Level, Level, Level][] = [
  [3, 2, 3],
  [3, 3, 3],
  [2, 3, 3],
  [3, 2, 2],
  [3, 3, 3],
  [2, 2, 3],
  [3, 3, 3],
  [3, 2, 3],
  [2, 3, 2],
  [3, 3, 3],
  [3, 2, 3],
  [2, 2, 2],
  [1, 1, 2],
  [2, 1, 1],
];

const SIGNAL_META: Record<SignalKey, { label: string; Icon: typeof Moon }> = {
  sleep: { label: "Sleep timing", Icon: Moon },
  movement: { label: "Movement & steps", Icon: Footprints },
  routine: { label: "Routine consistency", Icon: Clock },
};

const ACTIONS: MicroAction[] = [
  {
    id: "sleep-winddown",
    signal: "sleep",
    title: "Put your phone across the room 20 minutes early",
    body: "Late-night scrolling adds up quietly. Leaving your charger a few steps away makes winding down easier without needing willpower.",
    tip: "Charge phone out of reach 20 minutes before bed.",
    shiftLabel: "Sleep timing ran a bit later",
  },
  {
    id: "movement-walk",
    signal: "movement",
    title: "Take a 5-minute walk outside",
    body: "One slow loop around the corridor, stairs, or courtyard counts. No workout, no step target—just a short break from your seat.",
    tip: "One slow 5-minute walk away from the desk.",
    shiftLabel: "Movement dipped below your usual",
  },
  {
    id: "routine-anchor",
    signal: "routine",
    title: "Pick just one anchor for today",
    body: "When the day feels scattered, keep one easy fixed point—lunch at your usual hour, a short chai break, or closing the laptop at your Hard Stop.",
    tip: "Hold one simple anchor (meal or Hard Stop time).",
    shiftLabel: "Routine felt a little off rhythm",
  },
];

const pad = (n: number) => String(n).padStart(2, "0");

function dateKey(offsetDays: number, baseMs: number) {
  const d = new Date(baseMs);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function formatDateTime(ms: number) {
  return new Date(ms).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDate(ms: number) {
  return new Date(ms).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

function buildDemoLogs(baseMs: number): Record<string, DayLog> {
  const out: Record<string, DayLog> = {};
  DEMO_PATTERN.forEach(([sleep, movement, routine], idx) => {
    out[dateKey(idx - 13, baseMs)] = { sleep, movement, routine };
  });
  return out;
}

type SignalStatus = {
  key: SignalKey;
  dipped: boolean;
  todaySteady: boolean;
};

function detectDips(
  signals: SignalsState,
  baseMs: number,
): { ready: boolean; statuses: Record<SignalKey, SignalStatus> } {
  const keys: SignalKey[] = ["sleep", "movement", "routine"];
  const logs: Record<string, DayLog> = signals.demo
    ? (() => {
        const base = buildDemoLogs(baseMs);
        const merged: Record<string, DayLog> = { ...base };
        for (const [k, v] of Object.entries(signals.demoOverrides)) {
          merged[k] = { ...base[k], ...v };
        }
        return merged;
      })()
    : signals.logs;

  const window14 = Array.from({ length: 14 }, (_, i) => dateKey(i - 13, baseMs));
  const todayKey = window14[13];
  const last3Keys = window14.slice(11);
  let anyReady = false;

  const statuses = {} as Record<SignalKey, SignalStatus>;
  for (const key of keys) {
    if (!signals.enabled[key]) {
      statuses[key] = { key, dipped: false, todaySteady: false };
      continue;
    }
    const vals = (slice: string[]) =>
      slice
        .map((k) => logs[k]?.[key])
        .filter((v): v is Level => v === 1 || v === 2 || v === 3);

    const all = vals(window14);
    const prior = vals(window14.slice(0, 11));
    const recent = vals(last3Keys);
    const todayVal = logs[todayKey]?.[key];

    if (all.length < 3 || !recent.length) {
      statuses[key] = { key, dipped: false, todaySteady: false };
      continue;
    }

    anyReady = true;
    const source = prior.length >= 5 ? prior : all;
    const mean = source.reduce((a, b) => a + b, 0) / source.length;
    const variance = source.reduce((sum, v) => sum + (v - mean) ** 2, 0) / source.length;
    const spread = Math.max(0.28, Math.min(0.65, Math.sqrt(variance) || 0.3));
    const low = Math.max(1, mean - spread);

    const recentMean = recent.reduce((a, b) => a + b, 0) / recent.length;
    const dipped = recentMean < low || (todayVal !== undefined && todayVal < low);
    const todaySteady = todayVal !== undefined && todayVal >= low;
    statuses[key] = { key, dipped, todaySteady };
  }

  return { ready: anyReady, statuses };
}

export function Nudges() {
  const mounted = useMounted();
  const [signals] = useLocal<SignalsState>("cc.signals", SIGNALS_INITIAL);
  const [nudges, setNudges] = useLocal<NudgesState>("cc.nudges", NUDGES_INITIAL);
  const [resetKit, setResetKit] = useLocal<ResetItem[]>("cc.resetKit", RESET_KIT_INITIAL);
  const [prefs] = usePrefs();
  const [now] = useState(() => Date.now());
  const [previewCheckin, setPreviewCheckin] = useState(false);
  const [step, setStep] = useState<"tried" | "helped">("tried");
  const [showBrowse, setShowBrowse] = useState(false);
  const [feedback, setFeedback] = useState<string>("");

  const isSnoozed = mounted && nudges.snoozedUntil !== null && nudges.snoozedUntil > now;
  const hiddenByPrefs = prefs.pausePrompts || prefs.nudgeMicro === false || isSnoozed;

  const detection = useMemo(() => {
    if (!mounted) {
      return {
        ready: false,
        statuses: {
          sleep: { key: "sleep" as const, dipped: false, todaySteady: false },
          movement: { key: "movement" as const, dipped: false, todaySteady: false },
          routine: { key: "routine" as const, dipped: false, todaySteady: false },
        },
      };
    }
    return detectDips(signals, now);
  }, [mounted, signals, now]);

  const dippedActions = useMemo(
    () =>
      ACTIONS.filter(
        (a) =>
          signals.enabled[a.signal] &&
          detection.statuses[a.signal].dipped &&
          !nudges.dismissed.includes(a.id),
      ),
    [signals.enabled, detection.statuses, nudges.dismissed],
  );

  const browsableActions = useMemo(
    () =>
      ACTIONS.filter(
        (a) => signals.enabled[a.signal] && !nudges.dismissed.includes(a.id),
      ),
    [signals.enabled, nudges.dismissed],
  );

  const pending = nudges.pending;
  const checkinDue = Boolean(
    mounted && pending && (previewCheckin || now >= pending.dueAt),
  );

  const cardsToShow = dippedActions.length > 0 ? dippedActions : showBrowse ? browsableActions : [];

  function dismiss(id: string) {
    setNudges((prev) => ({
      ...prev,
      dismissed: prev.dismissed.includes(id) ? prev.dismissed : [...prev.dismissed, id],
    }));
  }

  function snooze24h() {
    const until = Date.now() + ONE_DAY_MS;
    setNudges((prev) => ({ ...prev, snoozedUntil: until }));
    setFeedback("Gentle nudges paused for 24 hours on this device.");
  }

  function resumeNudges() {
    setNudges((prev) => ({ ...prev, snoozedUntil: null }));
    setFeedback("");
  }

  function restoreDismissed() {
    setNudges((prev) => ({ ...prev, dismissed: [] }));
  }

  function startTrying(action: MicroAction, ts: number) {
    setNudges((prev) => ({
      ...prev,
      pending: {
        id: `${action.id}-${ts}`,
        nudgeId: action.id,
        signal: action.signal,
        title: action.title,
        tip: action.tip,
        startedAt: ts,
        dueAt: ts + THREE_DAYS_MS,
      },
    }));
    setPreviewCheckin(false);
    setStep("tried");
    setFeedback("");
  }

  function cancelPending() {
    setNudges((prev) => ({ ...prev, pending: null }));
    setPreviewCheckin(false);
    setStep("tried");
  }

  function handleNotTried() {
    setNudges((prev) => ({ ...prev, pending: null }));
    setPreviewCheckin(false);
    setStep("tried");
    setFeedback("No worries—no streak lost. The idea is here whenever you want it.");
  }

  function handleHelped(outcome: "yes" | "maybe" | "no") {
    if (!pending) return;
    if (outcome === "yes") {
      const savedAt = Date.now();
      setResetKit((prev) => {
        const exists = prev.some((item) => item.nudgeId === pending.nudgeId);
        if (exists) {
          return prev.map((item) =>
            item.nudgeId === pending.nudgeId ? { ...item, savedAt } : item,
          );
        }
        return [
          {
            id: `${pending.nudgeId}-${savedAt}`,
            nudgeId: pending.nudgeId,
            signal: pending.signal,
            title: pending.title,
            tip: pending.tip,
            savedAt,
          },
          ...prev,
        ];
      });
      setNudges((prev) => ({ ...prev, pending: null }));
      setFeedback("Saved to your Reset Kit so you can come back to what actually worked.");
    } else if (outcome === "maybe") {
      setNudges((prev) => ({ ...prev, pending: null }));
      setFeedback("Thanks for checking in. You can always try a different small step next time.");
    } else {
      setNudges((prev) => ({
        ...prev,
        pending: null,
        dismissed: prev.dismissed.includes(pending.nudgeId)
          ? prev.dismissed
          : [...prev.dismissed, pending.nudgeId],
      }));
      setFeedback("Good to know what doesn't fit right now. We tucked that suggestion away.");
    }
    setPreviewCheckin(false);
    setStep("tried");
  }

  function removeResetItem(id: string) {
    setResetKit((prev) => prev.filter((item) => item.id !== id));
  }

  const anyDismissed = mounted && nudges.dismissed.length > 0;

  return (
    <section className="mt-16" aria-labelledby="nudges-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="nudges-heading" className="text-3xl font-bold">
              Small steps &amp; your reset kit
            </h2>
            <PrivacyBadge kind="local" />
          </div>
          <p className="mt-2 text-slate-700">
            Optional micro-actions tied to your own baseline—never tasks you owe or clinical advice.
          </p>
        </div>

        {!hiddenByPrefs && anyDismissed && (
          <button type="button" className="btn-text text-slate-600" onClick={restoreDismissed}>
            <RotateCcw size={14} aria-hidden /> Show dismissed suggestions
          </button>
        )}
      </div>

      {feedback && (
        <div className="mt-4">
          <Notice>{feedback}</Notice>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {/* Left: Micro-action nudges + 3-day check-in */}
        <div className="space-y-4">
          {!mounted ? (
            <div className="panel p-6 text-sm text-slate-600">Opening your local suggestions…</div>
          ) : prefs.pausePrompts || prefs.nudgeMicro === false ? (
            <Notice tone="slate">
              <span className="inline-flex items-center gap-2 font-semibold">
                <PauseCircle size={16} aria-hidden /> Nudges are paused
              </span>
              <span className="mt-1 block text-sm text-slate-700">
                {prefs.pausePrompts
                  ? <>You turned on &ldquo;Pause prompts&rdquo; in Privacy controls.</>
                  : <>You turned off &ldquo;Micro-action nudges&rdquo; in Privacy controls.</>}{" "}
                Your Reset Kit on the right is still here whenever you need it.
              </span>
            </Notice>
          ) : isSnoozed && nudges.snoozedUntil ? (
            <div className="panel p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="flex items-center gap-2 text-lg font-bold">
                    <PauseCircle size={18} aria-hidden className="text-slate-600" />
                    Nudges snoozed
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Quiet until {formatDateTime(nudges.snoozedUntil)}. Nothing is piling up while you&apos;re away.
                  </p>
                </div>
                <button type="button" className="btn btn-line" onClick={resumeNudges}>
                  Resume now
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* 3-day follow-up check-in */}
              {pending && (
                <div className="panel arrive border-sage-600 bg-sage-100 p-5 sm:p-6">
                  {!checkinDue ? (
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-sage-800">
                          3-day check-in scheduled
                        </p>
                        <h3 className="mt-1 text-lg font-bold text-slate-900">
                          {pending.title}
                        </h3>
                        <p className="mt-1 text-sm text-slate-700">
                          We&apos;ll ask how it felt around {formatDate(pending.dueAt)}. No notifications—just waiting quietly here.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          className="btn btn-line"
                          onClick={() => {
                            setPreviewCheckin(true);
                            setStep("tried");
                          }}
                        >
                          <Sparkles size={15} aria-hidden /> Preview 3-day check-in now
                        </button>
                        <button type="button" className="btn-text text-slate-600" onClick={cancelPending}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-sage-800">
                        3-day check-in
                      </p>
                      <h3 className="mt-1 text-xl font-bold text-slate-900">
                        {step === "tried" ? "Did you try it?" : "Did it help?"}
                      </h3>
                      <p className="mt-1 text-sm text-slate-700">{pending.title}</p>

                      {step === "tried" ? (
                        <div className="mt-4 flex flex-wrap gap-2">
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => setStep("helped")}
                          >
                            <Check size={16} aria-hidden /> Yes, I tried it
                          </button>
                          <button
                            type="button"
                            className="btn btn-line"
                            onClick={handleNotTried}
                          >
                            Not really
                          </button>
                        </div>
                      ) : (
                        <div className="mt-4 flex flex-wrap gap-2">
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => handleHelped("yes")}
                          >
                            <BookmarkPlus size={16} aria-hidden /> Yes, it helped
                          </button>
                          <button
                            type="button"
                            className="btn btn-line"
                            onClick={() => handleHelped("maybe")}
                          >
                            A little
                          </button>
                          <button
                            type="button"
                            className="btn btn-line"
                            onClick={() => handleHelped("no")}
                          >
                            Not this time
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Active micro-action cards */}
              {cardsToShow.length > 0 ? (
                <div className="space-y-4">
                  {cardsToShow.map((action) => {
                    const { Icon, label } = SIGNAL_META[action.signal];
                    const status = detection.statuses[action.signal];
                    const isPendingThis = pending?.nudgeId === action.id;

                    return (
                      <article key={action.id} className="panel arrive p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-100 px-2.5 py-1 text-xs font-semibold text-sage-800">
                            <Icon size={13} aria-hidden />
                            {label}
                          </span>
                          {status.dipped && (
                            <span className="text-xs font-medium text-terra-800">
                              {status.todaySteady ? "Recent shift (today looks steadier)" : action.shiftLabel}
                            </span>
                          )}
                        </div>

                        <h3 className="mt-3 text-lg font-bold text-slate-900">
                          {action.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                          {action.body}
                        </p>

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            className="btn btn-primary"
                            disabled={isPendingThis}
                            onClick={() => startTrying(action, Date.now())}
                          >
                            {isPendingThis ? "Check-in scheduled" : "I tried this"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-line"
                            onClick={snooze24h}
                          >
                            Snooze 24h
                          </button>
                          <button
                            type="button"
                            className="btn-text ml-1 text-slate-600"
                            onClick={() => dismiss(action.id)}
                          >
                            Dismiss
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="panel p-5 sm:p-6">
                  <h3 className="text-lg font-bold text-slate-900">
                    {detection.ready
                      ? "Nothing is nudging you right now"
                      : "Waiting for a few days of rhythm"}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-700">
                    {detection.ready
                      ? "Your enabled signals look steady with your own baseline—or you dismissed today's cards."
                      : "Once 3 or more days are logged above (or the 14-day demo baseline is turned on), gentle micro-actions appear here whenever a signal dips."}
                  </p>
                  {browsableActions.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-line mt-4"
                      onClick={() => setShowBrowse(true)}
                    >
                      Browse gentle ideas
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Right: My Reset Kit ("What Actually Helped Me") */}
        <aside className="panel h-fit p-5 sm:p-6" aria-labelledby="reset-kit-heading">
          <div className="flex items-center justify-between gap-2">
            <h3 id="reset-kit-heading" className="flex items-center gap-2 text-lg font-bold">
              <HeartHandshake size={18} aria-hidden className="text-sage-600" />
              My Reset Kit
            </h3>
            <span className="text-xs font-medium text-slate-600">
              What actually helped me
            </span>
          </div>

          {!mounted ? (
            <p className="mt-3 text-sm text-slate-600">Loading your saved kit…</p>
          ) : resetKit.length === 0 ? (
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Nothing saved yet. Whenever you mark a 3-day check-in as &ldquo;Yes, it helped&rdquo;, it lands here automatically so you can reuse what works on tough days.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {resetKit.map((item) => {
                const { Icon, label } = SIGNAL_META[item.signal];
                return (
                  <li key={item.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-sage-800">
                        <Icon size={13} aria-hidden />
                        {label}
                        <span className="font-normal text-slate-600">
                          · saved {formatDate(item.savedAt)}
                        </span>
                      </p>
                      <p className="mt-1 font-semibold text-slate-900">{item.title}</p>
                      <p className="mt-0.5 text-sm text-slate-600">{item.tip}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeResetItem(item.id)}
                      aria-label={`Remove "${item.title}" from My Reset Kit`}
                      className="grid size-9 shrink-0 place-items-center rounded-ctl text-slate-600 hover:bg-terra-100 hover:text-terra-800"
                    >
                      <X size={16} aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </section>
  );
}
