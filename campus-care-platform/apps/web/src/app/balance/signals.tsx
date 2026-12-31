"use client";
import { Activity, Clock, Footprints, Moon, RotateCcw, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { Notice, PrivacyBadge, Switch } from "@/components/ui";
import { useLocal, useMounted, usePrefs } from "@/lib/client";

type SignalKey = "sleep" | "movement" | "routine";
type ViewKey = "all" | SignalKey;
type Level = 1 | 2 | 3;
type DayLog = Partial<Record<SignalKey, Level>>;

type SignalsState = {
  enabled: Record<SignalKey, boolean>;
  logs: Record<string, DayLog>;
  demo: boolean;
  demoOverrides: Record<string, DayLog>;
};

const INITIAL: SignalsState = {
  enabled: { sleep: true, movement: true, routine: true },
  logs: {},
  demo: false,
  demoOverrides: {},
};

const SIGNALS: {
  key: SignalKey;
  label: string;
  hint: string;
  Icon: typeof Moon;
  options: { value: Level; label: string }[];
  axis: [string, string, string]; // [level 3, level 2, level 1]
}[] = [
  {
    key: "sleep",
    label: "Sleep timing",
    hint: "Late-night screen use or first check in the morning.",
    Icon: Moon,
    options: [
      { value: 3, label: "Usual hours" },
      { value: 2, label: "A bit late" },
      { value: 1, label: "Very late" },
    ],
    axis: ["Usual", "A bit late", "Very late"],
  },
  {
    key: "movement",
    label: "Movement & steps",
    hint: "Walks, stairs, or short breaks away from your desk.",
    Icon: Footprints,
    options: [
      { value: 3, label: "Moved plenty" },
      { value: 2, label: "A little" },
      { value: 1, label: "Mostly seated" },
    ],
    axis: ["Plenty", "A little", "Seated"],
  },
  {
    key: "routine",
    label: "Routine consistency",
    hint: "Meals, classes, and wind-down near your usual times.",
    Icon: Clock,
    options: [
      { value: 3, label: "Steady day" },
      { value: 2, label: "Mixed" },
      { value: 1, label: "Off rhythm" },
    ],
    axis: ["Steady", "Mixed", "Off"],
  },
];

// 14-day deterministic sample (index 0 = 13 days ago, index 13 = today).
// Days 0..10 establish a steady personal baseline; days 11..13 show a gentle recent dip.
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

const pad = (n: number) => String(n).padStart(2, "0");

function dateKey(offsetDays: number, baseMs: number) {
  const d = new Date(baseMs);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function shortDay(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { weekday: "short" });
}

function formatDay(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

function scoreForDay(log: DayLog | undefined, keys: SignalKey[]): number | null {
  if (!log || !keys.length) return null;
  const vals: number[] = [];
  for (const k of keys) {
    const v = log[k];
    if (v === 1 || v === 2 || v === 3) vals.push(v);
  }
  if (!vals.length) return null;
  return vals.reduce((sum, v) => sum + v, 0) / vals.length;
}

function levelWord(value: number, axis: [string, string, string]) {
  if (value >= 2.45) return axis[0];
  if (value >= 1.6) return axis[1];
  return axis[2];
}

function buildDemoLogs(baseMs: number): Record<string, DayLog> {
  const out: Record<string, DayLog> = {};
  DEMO_PATTERN.forEach(([sleep, movement, routine], idx) => {
    out[dateKey(idx - 13, baseMs)] = { sleep, movement, routine };
  });
  return out;
}

type DayPoint = { key: string; label: string; fullDate: string; value: number | null; isToday: boolean };
type BaselineStats = { mean: number; low: number; high: number; count: number; ready: boolean; established: boolean };

function computeBaseline(
  logs: Record<string, DayLog>,
  keys: SignalKey[],
  baseMs: number,
): BaselineStats {
  const window14 = Array.from({ length: 14 }, (_, i) => dateKey(i - 13, baseMs));
  const allVals = window14.map((k) => scoreForDay(logs[k], keys)).filter((v): v is number => v !== null);
  const priorVals = window14
    .slice(0, 11)
    .map((k) => scoreForDay(logs[k], keys))
    .filter((v): v is number => v !== null);

  // Use days prior to the last 3 once enough history exists so a short shift stays visible.
  const source = priorVals.length >= 5 ? priorVals : allVals;
  if (allVals.length < 3) {
    return { mean: 2, low: 1.5, high: 2.5, count: allVals.length, ready: false, established: false };
  }

  const mean = source.reduce((a, b) => a + b, 0) / source.length;
  const variance = source.reduce((sum, v) => sum + (v - mean) ** 2, 0) / source.length;
  const spread = Math.max(0.28, Math.min(0.65, Math.sqrt(variance) || 0.3));
  return {
    mean,
    low: Math.max(1, mean - spread),
    high: Math.min(3, mean + spread),
    count: allVals.length,
    ready: true,
    established: allVals.length >= 10,
  };
}

export function Signals() {
  const mounted = useMounted();
  const [state, setState] = useLocal<SignalsState>("cc.signals", INITIAL);
  const [prefs] = usePrefs();
  const [view, setView] = useState<ViewKey>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  const enabledKeys = useMemo(
    () => SIGNALS.filter((s) => state.enabled[s.key]).map((s) => s.key),
    [state.enabled],
  );

  const effectiveView: ViewKey =
    view === "all"
      ? enabledKeys.length === 1
        ? enabledKeys[0]
        : "all"
      : enabledKeys.includes(view)
        ? view
        : enabledKeys[0] ?? "all";

  const activeKeys = useMemo(
    () => (effectiveView === "all" ? enabledKeys : [effectiveView]),
    [effectiveView, enabledKeys],
  );

  const todayKey = mounted ? dateKey(0, now) : "";

  const activeLogs = useMemo(() => {
    if (!mounted) return {};
    if (!state.demo) return state.logs;
    const base = buildDemoLogs(now);
    const merged: Record<string, DayLog> = { ...base };
    for (const [k, v] of Object.entries(state.demoOverrides)) {
      merged[k] = { ...base[k], ...v };
    }
    return merged;
  }, [mounted, state.demo, state.logs, state.demoOverrides, now]);

  const points: DayPoint[] = useMemo(() => {
    if (!mounted) return [];
    return Array.from({ length: 7 }, (_, i) => {
      const k = dateKey(i - 6, now);
      return {
        key: k,
        label: i === 6 ? "Today" : shortDay(k),
        fullDate: formatDay(k),
        value: scoreForDay(activeLogs[k], activeKeys),
        isToday: i === 6,
      };
    });
  }, [mounted, activeLogs, activeKeys, now]);

  const baseline = useMemo(() => {
    if (!mounted) return { mean: 2, low: 1.5, high: 2.5, count: 0, ready: false, established: false };
    return computeBaseline(activeLogs, activeKeys, now);
  }, [mounted, activeLogs, activeKeys, now]);

  const axisLabels: [string, string, string] =
    effectiveView === "all"
      ? ["Steady", "Mixed", "Shifted"]
      : SIGNALS.find((s) => s.key === effectiveView)!.axis;

  const todayLog = todayKey ? activeLogs[todayKey] ?? {} : {};
  const shiftedDays = baseline.ready
    ? points.filter((p) => p.value !== null && p.value < baseline.low).length
    : 0;

  function toggleSignal(key: SignalKey, next: boolean) {
    setState((prev) => ({
      ...prev,
      enabled: { ...prev.enabled, [key]: next },
    }));
  }

  function setTodayValue(key: SignalKey, value: Level) {
    if (!todayKey) return;
    setState((prev) => {
      if (prev.demo) {
        const cur = prev.demoOverrides[todayKey] ?? {};
        const nextVal = cur[key] === value ? undefined : value;
        return {
          ...prev,
          demoOverrides: {
            ...prev.demoOverrides,
            [todayKey]: { ...cur, [key]: nextVal },
          },
        };
      }
      const cur = prev.logs[todayKey] ?? {};
      const nextVal = cur[key] === value ? undefined : value;
      return {
        ...prev,
        logs: {
          ...prev.logs,
          [todayKey]: { ...cur, [key]: nextVal },
        },
      };
    });
    setSelected(todayKey);
  }

  function toggleDemo() {
    setState((prev) => ({
      ...prev,
      demo: !prev.demo,
      demoOverrides: {},
    }));
    setSelected(null);
  }

  function clearMyCheckins() {
    setState((prev) => ({
      ...prev,
      logs: {},
      demo: false,
      demoOverrides: {},
    }));
    setSelected(null);
  }

  const focusedPoint =
    points.find((p) => p.key === selected) ??
    [...points].reverse().find((p) => p.value !== null) ??
    points[points.length - 1];

  return (
    <section className="mt-16" aria-labelledby="signals-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="signals-heading" className="text-3xl font-bold">
              Your private rhythm baseline
            </h2>
            <PrivacyBadge kind="local" />
          </div>
          <p className="mt-2 text-slate-700">
            Notice quiet shifts in your own routine over time. Nothing here is shared, scored clinically, or compared to other students.
          </p>
        </div>

        <button
          type="button"
          className={state.demo ? "btn btn-primary" : "btn btn-line"}
          aria-pressed={state.demo}
          onClick={toggleDemo}
        >
          <Sparkles size={16} aria-hidden />
          {state.demo ? "Demo baseline: On" : "Load 14-day demo baseline"}
        </button>
      </div>

      {state.demo && (
        <div className="mt-4">
          <Notice>
            <strong>Showing a 14-day sample baseline</strong> (Weeks 1–2 steady, with a lighter dip over the last few days). Tap today&apos;s check-in below to see it update live. Your own saved logs are kept untouched until you switch demo mode off.
          </Notice>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        {/* Left column: Consent toggles + 1-tap check-in */}
        <div className="space-y-6">
          <div className="panel p-5 sm:p-6">
            <h3 className="text-lg font-bold">Choose what to track</h3>
            <p className="mt-1 text-sm text-slate-600">
              Every signal is optional and stays in this browser. Turning one off removes it from your check-in and graph.
            </p>
            <div className="mt-4 divide-y divide-line">
              {SIGNALS.map(({ key, label, hint }) => (
                <div key={key} className="py-2 first:pt-0 last:pb-0">
                  <Switch
                    checked={state.enabled[key]}
                    onChange={(v) => toggleSignal(key, v)}
                    label={label}
                    hint={hint}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="panel p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-lg font-bold">Today&apos;s quick check-in</h3>
              <span className="text-sm text-slate-600">
                {mounted ? formatDay(todayKey) : "Loading…"}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              One tap per signal whenever it suits you. Tap again to clear.
            </p>

            {enabledKeys.length === 0 ? (
              <p className="mt-4 text-sm text-slate-700">
                All signals are turned off right now. Toggle one on above to start checking in.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {SIGNALS.filter((s) => state.enabled[s.key]).map(({ key, label, Icon, options }) => (
                  <fieldset key={key}>
                    <legend className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <Icon size={16} aria-hidden className="text-sage-600" />
                      {label}
                    </legend>
                    <div className="flex flex-wrap gap-2">
                      {options.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          className="chip"
                          aria-pressed={mounted && todayLog[key] === opt.value}
                          onClick={() => setTodayValue(key, opt.value)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                ))}
              </div>
            )}

            {mounted && !state.demo && Object.keys(state.logs).length > 0 && (
              <button
                type="button"
                className="btn-text mt-4 text-slate-600"
                onClick={clearMyCheckins}
              >
                <RotateCcw size={14} aria-hidden /> Clear my check-ins
              </button>
            )}
          </div>
        </div>

        {/* Right column: Private SVG baseline trend graph */}
        <div className="panel flex flex-col p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-bold">
                <Activity size={18} aria-hidden className="text-sage-600" />
                Last 7 days vs your baseline
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                {!mounted
                  ? "Opening your local graph…"
                  : enabledKeys.length === 0
                    ? "Turn on at least one signal to draw your graph."
                    : baseline.established
                      ? `Personal band built from ${baseline.count} logged days (Weeks 1–2 rhythm).`
                      : baseline.ready
                        ? `Early band from ${baseline.count} of 14 logged days. Still learning your usual rhythm.`
                        : `Learning your rhythm (${baseline.count} of 14 days logged). Log 3 days to see your personal band.`}
              </p>
            </div>
          </div>

          {enabledKeys.length > 1 && (
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Signal shown on graph">
              <button
                type="button"
                className="chip"
                aria-pressed={effectiveView === "all"}
                onClick={() => setView("all")}
              >
                Combined rhythm
              </button>
              {SIGNALS.filter((s) => state.enabled[s.key]).map((s) => (
                <button
                  key={s.key}
                  type="button"
                  className="chip"
                  aria-pressed={effectiveView === s.key}
                  onClick={() => setView(s.key)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}

          {mounted && enabledKeys.length > 0 ? (
            <>
              <div className="mt-5">
                <BaselineChart
                  points={points}
                  baseline={baseline}
                  axis={axisLabels}
                  selectedKey={focusedPoint?.key ?? null}
                  onSelect={setSelected}
                  signalLabel={
                    effectiveView === "all"
                      ? "combined daily rhythm"
                      : SIGNALS.find((s) => s.key === effectiveView)!.label.toLowerCase()
                  }
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden className="inline-block h-3 w-5 rounded bg-sage-200 border border-dashed border-sage-600" />
                  Your usual range
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden className="inline-block size-2.5 rounded-full bg-sage-600" />
                  Within or above your usual
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden className="inline-block size-2.5 rounded-full bg-terra-600" />
                  Below your usual
                </span>
              </div>

              {focusedPoint && (
                <div className="mt-4 rounded-ctl bg-slate-100 px-4 py-3 text-sm text-slate-900">
                  {focusedPoint.value !== null ? (
                    <p>
                      <strong>{focusedPoint.fullDate}:</strong>{" "}
                      {levelWord(focusedPoint.value, axisLabels)}.{" "}
                      {baseline.ready ? (
                        focusedPoint.value < baseline.low ? (
                          <span className="text-terra-800">
                            A little below your usual range.
                          </span>
                        ) : (
                          <span className="text-sage-800">
                            Close to your usual rhythm.
                          </span>
                        )
                      ) : (
                        <span className="text-slate-600">
                          Saved toward your personal baseline.
                        </span>
                      )}
                    </p>
                  ) : (
                    <p className="text-slate-600">
                      <strong>{focusedPoint.fullDate}:</strong> No check-in logged yet.
                    </p>
                  )}
                </div>
              )}

              {!prefs.pausePrompts && prefs.nudgeBaseline !== false && baseline.ready && shiftedDays >= 2 && (
                <p className="mt-4 border-l-4 border-terra-600 pl-3 text-sm text-slate-700">
                  A couple of recent days dipped below your own usual pattern. That&apos;s just a quiet heads-up—not a label. You could try pulling your Hard Stop earlier tonight or taking one low-effort break.
                </p>
              )}

              {/* Subtle 14-day baseline learning bar */}
              <div className="mt-auto pt-5">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>Baseline window (Weeks 1–2)</span>
                  <span className="tabular-nums font-medium">{baseline.count} / 14 days</span>
                </div>
                <div
                  className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100"
                  role="progressbar"
                  aria-label="Baseline learning progress"
                  aria-valuemin={0}
                  aria-valuemax={14}
                  aria-valuenow={baseline.count}
                >
                  <div
                    className="h-full rounded-full bg-sage-600 transition-[width] duration-300"
                    style={{ width: `${Math.min(100, (baseline.count / 14) * 100)}%` }}
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="mt-6 grid flex-1 place-content-center rounded-ctl border border-dashed border-line p-8 text-center text-sm text-slate-600">
              {mounted
                ? "Enable a signal on the left, or load the 14-day demo baseline to preview the chart."
                : "Loading your private baseline…"}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function BaselineChart({
  points,
  baseline,
  axis,
  selectedKey,
  onSelect,
  signalLabel,
}: {
  points: DayPoint[];
  baseline: BaselineStats;
  axis: [string, string, string];
  selectedKey: string | null;
  onSelect: (key: string) => void;
  signalLabel: string;
}) {
  const W = 560;
  const H = 228;
  const PAD = { top: 22, right: 24, bottom: 38, left: 74 };
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const xAt = (i: number) => PAD.left + (points.length <= 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const yAt = (v: number) => PAD.top + ((3 - v) / 2) * plotH;

  // Build line segments across consecutive logged days without bridging gaps.
  const segments: string[] = [];
  let current: string[] = [];
  points.forEach((p, i) => {
    if (p.value === null) {
      if (current.length > 1) segments.push(current.join(" "));
      current = [];
      return;
    }
    const cmd = current.length === 0 ? "M" : "L";
    current.push(`${cmd} ${xAt(i).toFixed(1)} ${yAt(p.value).toFixed(1)}`);
  });
  if (current.length > 1) segments.push(current.join(" "));

  const summary = points
    .map((p) => (p.value === null ? `${p.label}: not logged` : `${p.label}: ${levelWord(p.value, axis)}`))
    .join(", ");

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Private 7-day ${signalLabel} graph`}
        className="block h-auto w-full overflow-visible"
      >
        <title>{`Last 7 days of ${signalLabel} compared to your personal baseline`}</title>
        <desc>
          {baseline.ready
            ? `Your usual range is highlighted as a shaded horizontal band. Daily entries: ${summary}.`
            : `Still learning your baseline (${baseline.count} of 14 days logged). Daily entries: ${summary}.`}
        </desc>

        {/* Horizontal guide lines */}
        {([3, 2, 1] as const).map((lvl, idx) => {
          const y = yAt(lvl);
          return (
            <g key={lvl}>
              <line
                x1={PAD.left}
                x2={W - PAD.right}
                y1={y}
                y2={y}
                stroke="var(--color-line)"
                strokeWidth="1"
              />
              <text
                x={PAD.left - 12}
                y={y + 4}
                textAnchor="end"
                fontSize="12"
                fill="var(--color-slate-600)"
              >
                {axis[idx]}
              </text>
            </g>
          );
        })}

        {/* Personal baseline band */}
        {baseline.ready && (
          <g>
            <rect
              x={PAD.left}
              y={yAt(baseline.high)}
              width={plotW}
              height={Math.max(4, yAt(baseline.low) - yAt(baseline.high))}
              rx="6"
              fill="var(--color-sage-200)"
              fillOpacity="0.6"
            />
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={yAt(baseline.high)}
              y2={yAt(baseline.high)}
              stroke="var(--color-sage-600)"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={yAt(baseline.low)}
              y2={yAt(baseline.low)}
              stroke="var(--color-sage-600)"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <text
              x={W - PAD.right}
              y={Math.max(12, yAt(baseline.high) - 6)}
              textAnchor="end"
              fontSize="11"
              fontWeight="600"
              fill="var(--color-sage-800)"
            >
              {baseline.established ? "Your baseline band" : "Early baseline"}
            </text>
          </g>
        )}

        {/* Trend line */}
        {segments.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill="none"
            stroke="var(--color-slate-900)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

        {/* Day markers & clickable hit targets */}
        {points.map((p, i) => {
          const x = xAt(i);
          const isSelected = p.key === selectedKey;
          const below = baseline.ready && p.value !== null && p.value < baseline.low;
          const y = p.value !== null ? yAt(p.value) : yAt(2);

          return (
            <g
              key={p.key}
              role="button"
              tabIndex={0}
              aria-label={`${p.fullDate}: ${p.value !== null ? levelWord(p.value, axis) : "No check-in"}`}
              onClick={() => onSelect(p.key)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(p.key);
                }
              }}
              className="group cursor-pointer focus-visible:outline-none"
            >
              {/* Generous invisible hit area */}
              <rect
                x={x - plotW / 14}
                y={PAD.top}
                width={plotW / 7}
                height={plotH + PAD.bottom}
                fill="transparent"
              />

              {/* Visible keyboard focus indicator */}
              <circle
                cx={x}
                cy={y}
                r="14"
                fill="none"
                stroke="var(--color-sage-600)"
                strokeWidth="2.5"
                className="opacity-0 group-focus-visible:opacity-100"
              />

              {isSelected && (
                <circle
                  cx={x}
                  cy={y}
                  r={p.value !== null ? 11 : 8}
                  fill="none"
                  stroke={below ? "var(--color-terra-600)" : "var(--color-sage-600)"}
                  strokeWidth="2"
                  strokeOpacity="0.45"
                />
              )}

              {p.value !== null ? (
                <circle
                  cx={x}
                  cy={y}
                  r={p.isToday ? 6.5 : 5}
                  fill={below ? "var(--color-terra-600)" : "var(--color-sage-600)"}
                  stroke="var(--color-paper)"
                  strokeWidth="2.5"
                />
              ) : (
                <circle
                  cx={x}
                  cy={y}
                  r="3.5"
                  fill="var(--color-paper)"
                  stroke="var(--color-line)"
                  strokeWidth="1.5"
                />
              )}

              <text
                x={x}
                y={H - 12}
                textAnchor="middle"
                fontSize="12"
                fontWeight={p.isToday || isSelected ? "700" : "500"}
                fill={p.isToday || isSelected ? "var(--color-slate-900)" : "var(--color-slate-600)"}
              >
                {p.label}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Screen-reader detail */}
      <ul className="sr-only">
        {points.map((p) => (
          <li key={p.key}>
            {p.fullDate}: {p.value !== null ? levelWord(p.value, axis) : "No check-in logged"}
          </li>
        ))}
      </ul>
    </div>
  );
}
