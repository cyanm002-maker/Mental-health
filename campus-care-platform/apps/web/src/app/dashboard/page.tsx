'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { VisibilityMode } from '@campuscare/shared-contracts';
import { readVaultState, writeVaultState } from '@/lib/localVault';
import { isSupabaseConfigured } from '@/lib/supabase';

const MOODS = [
  { id: 'heavy', label: 'Heavy', symbol: '○', note: 'Slow down today. Reaching out or taking a quiet pause is enough.' },
  { id: 'tired', label: 'Tired', symbol: '◐', note: 'Rest counts as progress. Consider keeping your hard-stop earlier tonight.' },
  { id: 'steady', label: 'Steady', symbol: '◎', note: 'A balanced baseline. Protect one small break between study blocks.' },
  { id: 'light', label: 'Light', symbol: '◉', note: 'Nice momentum. Notice what helped your energy feel lighter today.' },
  { id: 'calm', label: 'Calm', symbol: '✦', note: 'Grounded and clear. Carry this pace gently into the evening.' },
];

const HABITS = [
  { id: 'water', label: 'Refill water & step away from desk (5 min)' },
  { id: 'screen-break', label: 'No study tabs during lunch' },
  { id: 'walk', label: 'Short evening walk or stretch' },
  { id: 'hard-stop', label: 'Honor tonight’s hard-stop time' },
];

const WEEKLY_EFFORT = [
  { day: 'Mon', score: 62 },
  { day: 'Tue', score: 74 },
  { day: 'Wed', score: 68 },
  { day: 'Thu', score: 82 },
  { day: 'Fri', score: 76 },
  { day: 'Sat', score: 88 },
  { day: 'Sun', score: 80 },
];

const BREATH_PHASES = [
  { label: 'Inhale', seconds: 4, scale: 1.15 },
  { label: 'Hold', seconds: 7, scale: 1.2 },
  { label: 'Exhale', seconds: 8, scale: 0.9 },
] as const;

const DEFAULT_PHASE = BREATH_PHASES[0];
const DEFAULT_MOOD = {
  id: 'steady',
  label: 'Steady',
  symbol: '◎',
  note: 'A balanced baseline. Protect one small break between study blocks.',
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const [displayName, setDisplayName] = useState('Student');
  const [visibility, setVisibility] = useState<VisibilityMode>('anonymous');
  const [selectedMood, setSelectedMood] = useState('steady');
  const [hardStopTime, setHardStopTime] = useState('21:30');
  const [completedHabits, setCompletedHabits] = useState<string[]>(['water', 'screen-break']);
  const [energyNote, setEnergyNote] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);

  // Breathing timer state
  const [breathRunning, setBreathRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(DEFAULT_PHASE.seconds);

  const supabaseLive = isSupabaseConfigured();

  useEffect(() => {
    const sync = () => {
      const state = readVaultState();
      setDisplayName(state.authDisplayName || 'Student');
      setVisibility(state.visibilityMode);
      setSelectedMood(state.selectedMood || 'steady');
      setHardStopTime(state.hardStopTime || '21:30');
      setCompletedHabits(state.completedHabits ?? ['water', 'screen-break']);
      setEnergyNote(state.energyNote || '');
    };
    sync();
    window.addEventListener('campuscare:vault-updated', sync);
    return () => window.removeEventListener('campuscare:vault-updated', sync);
  }, []);

  useEffect(() => {
    if (!breathRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        setPhaseIdx((curr) => {
          const next = (curr + 1) % BREATH_PHASES.length;
          return next;
        });
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [breathRunning]);

  useEffect(() => {
    if (secondsLeft === 0) {
      setSecondsLeft((BREATH_PHASES[phaseIdx] ?? DEFAULT_PHASE).seconds);
    }
  }, [secondsLeft, phaseIdx]);

  function handleMoodSelect(moodId: string) {
    setSelectedMood(moodId);
    writeVaultState({ selectedMood: moodId });
  }

  function toggleHabit(habitId: string) {
    const next = completedHabits.includes(habitId)
      ? completedHabits.filter((id) => id !== habitId)
      : [...completedHabits, habitId];
    setCompletedHabits(next);
    writeVaultState({ completedHabits: next });
  }

  function handleHardStopChange(value: string) {
    setHardStopTime(value);
    writeVaultState({ hardStopTime: value });
  }

  function handleSaveNote() {
    writeVaultState({ energyNote });
    setNoteSaved(true);
    window.setTimeout(() => setNoteSaved(false), 2000);
  }

  const activeMood = MOODS.find((m) => m.id === selectedMood) ?? DEFAULT_MOOD;
  const breathPhase = BREATH_PHASES[phaseIdx] ?? DEFAULT_PHASE;

  // Build simple crisp SVG path for effort-over-outcome curve
  const chartW = 540;
  const chartH = 170;
  const padX = 28;
  const padY = 20;
  const pts = WEEKLY_EFFORT.map((item, i) => {
    const x = padX + (i / (WEEKLY_EFFORT.length - 1)) * (chartW - padX * 2);
    const y = chartH - padY - ((item.score - 40) / 60) * (chartH - padY * 2);
    return { ...item, x, y };
  });
  const firstPt = pts[0] ?? { x: padX, y: chartH - padY };
  const lastPt = pts[pts.length - 1] ?? { x: chartW - padX, y: chartH - padY };
  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${lastPt.x} ${chartH - padY} L ${firstPt.x} ${chartH - padY} Z`;

  return (
    <div>
      {/* Welcome Banner */}
      <section className="dash-banner" aria-label="Dashboard overview">
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <span className={`supabase-badge${supabaseLive ? '' : ' preview'}`}>
              <span className="support-dot" style={{ background: supabaseLive ? '#2a7d56' : '#3b6ad4' }} />
              {supabaseLive ? 'Supabase Cloud Connected' : 'Frontend Preview · Ready for Supabase'}
            </span>
            <span className="tag-pill">
              Visibility: {visibility === 'anonymous' ? 'Anonymous' : 'Visible Alias'}
            </span>
          </div>
          <h1 className="dash-greeting">
            {getGreeting()}, {displayName.split(' ')[0]}
          </h1>
          <p style={{ margin: 0, fontSize: '0.9rem', color: '#535f6b' }}>
            Your calm routine overview. Personal notes and check-ins stay strictly on-device until you connect Supabase.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <Link href="/rooms" className="btn-pill btn-pill-soft">
            Open Anonymous Rooms
          </Link>
          <Link href="/signin" className="btn-pill">
            Account / Switch
          </Link>
        </div>
      </section>

      <div className="dash-grid">
        {/* Daily Mood Check-In */}
        <section className="dash-card col-span-7" aria-label="Daily Mood Check-In">
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
              <span className="card-label">Daily Check-In</span>
              <span style={{ fontSize: '0.74rem', color: '#768390' }}>Saved on-device</span>
            </div>
            <h2 style={{ margin: '0.45rem 0 0.25rem', fontSize: '1.5rem', fontWeight: 400, letterSpacing: '-0.03em' }}>
              How is your energy feeling right now?
            </h2>

            <div className="mood-row">
              {MOODS.map((mood) => (
                <button
                  key={mood.id}
                  type="button"
                  className={`mood-btn${selectedMood === mood.id ? ' selected' : ''}`}
                  onClick={() => handleMoodSelect(mood.id)}
                >
                  <span style={{ fontSize: '1.45rem', lineHeight: 1 }} aria-hidden="true">{mood.symbol}</span>
                  <span>{mood.label}</span>
                </button>
              ))}
            </div>
          </div>

          <p
            style={{
              margin: '1.25rem 0 0',
              padding: '0.85rem 1rem',
              borderRadius: '14px',
              background: '#f5f9fc',
              fontSize: '0.85rem',
              color: '#425574',
              lineHeight: 1.5,
            }}
          >
            <strong>{activeMood.label}:</strong> {activeMood.note}
          </p>
        </section>

        {/* Live Breathing Reset */}
        <section className="dash-card dash-card-blue col-span-5" aria-label="4-7-8 Breathing Timer">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="card-label" style={{ color: '#28529e' }}>Quick Reset &middot; 4-7-8</span>
            <span style={{ fontSize: '0.74rem', color: '#536885' }}>1 minute pause</span>
          </div>

          <div
            className="breathing-ring"
            style={{
              transform: breathRunning ? `scale(${breathPhase.scale})` : 'scale(1)',
            }}
          >
            <div style={{ fontSize: '2.1rem', fontWeight: 400, letterSpacing: '-0.04em', color: '#1b3e82' }}>
              {breathRunning ? (secondsLeft || breathPhase.seconds) : '4·7·8'}
            </div>
            <div style={{ fontSize: '0.8rem', fontWeight: 500, color: '#33538f' }}>
              {breathRunning ? breathPhase.label : 'Ready'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn-pill btn-pill-dark"
              onClick={() => setBreathRunning((v) => !v)}
            >
              {breathRunning ? 'Pause' : 'Start breathing'}
            </button>
            <button
              type="button"
              className="btn-pill"
              onClick={() => {
                setBreathRunning(false);
                setPhaseIdx(0);
                setSecondsLeft(DEFAULT_PHASE.seconds);
              }}
            >
              Reset
            </button>
          </div>
        </section>

        {/* Effort-Over-Outcome Weekly Chart */}
        <section className="dash-card col-span-8" aria-label="Effort-Over-Outcome Weekly Recap">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <span className="card-label">Weekly Rhythm</span>
              <h2 style={{ margin: '0.35rem 0 0', fontSize: '1.45rem', fontWeight: 400, letterSpacing: '-0.03em' }}>
                Effort-over-outcome balance
              </h2>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="stat-value" style={{ fontSize: '1.9rem', margin: 0 }}>76%</div>
              <div style={{ fontSize: '0.75rem', color: '#2a7d56', fontWeight: 600 }}>Steady pace this week</div>
            </div>
          </div>

          <div style={{ marginTop: '1rem', width: '100%', overflowX: 'auto' }}>
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              width="100%"
              height="180"
              role="img"
              aria-label="Weekly balance curve showing steady effort from Monday to Sunday"
            >
              <defs>
                <linearGradient id="effortFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7aa6ea" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#7aa6ea" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <path d={areaPath} fill="url(#effortFill)" />
              <path d={linePath} fill="none" stroke="#3b6ad4" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" />
              {pts.map((p) => (
                <g key={p.day}>
                  <circle cx={p.x} cy={p.y} r="5" fill="#ffffff" stroke="#3b6ad4" strokeWidth="2.5" />
                  <text
                    x={p.x}
                    y={chartH - 2}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#768390"
                  >
                    {p.day}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </section>

        {/* Hard-Stop & Micro-Habits */}
        <section className="dash-card dash-card-sage col-span-4" aria-label="Hard-Stop Schedule">
          <div>
            <span className="card-label" style={{ color: '#4f6644' }}>On-Device Routine</span>
            <h2 style={{ margin: '0.35rem 0 0.75rem', fontSize: '1.35rem', fontWeight: 400, letterSpacing: '-0.03em' }}>
              Tonight&apos;s Hard Stop
            </h2>
            <input
              type="time"
              value={hardStopTime}
              onChange={(e) => handleHardStopChange(e.target.value)}
              className="field-input"
              aria-label="Daily hard-stop time"
              style={{
                background: 'rgba(255,255,255,0.85)',
                fontSize: '1.35rem',
                fontWeight: 500,
                padding: '0.6rem 0.9rem',
                marginBottom: '1rem',
              }}
            />

            <div style={{ display: 'grid', gap: '0.45rem' }}>
              {HABITS.map((habit) => {
                const checked = completedHabits.includes(habit.id);
                return (
                  <label key={habit.id} className="habit-item">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleHabit(habit.id)}
                    />
                    <span style={{ textDecoration: checked ? 'line-through' : 'none', opacity: checked ? 0.65 : 1 }}>
                      {habit.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div style={{ marginTop: '0.85rem', fontSize: '0.76rem', color: '#4f6644' }}>
            {completedHabits.length} of {HABITS.length} gentle habits checked today
          </div>
        </section>

        {/* Energy Reflection Note */}
        <section className="dash-card col-span-6" aria-label="Private Energy Note">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="card-label">Private Reflection</span>
            <span style={{ fontSize: '0.74rem', color: '#768390' }}>Local vault only</span>
          </div>
          <h3 style={{ margin: '0.4rem 0 0.75rem', fontSize: '1.25rem', fontWeight: 400 }}>
            One small thing you showed up for today
          </h3>
          <textarea
            rows={4}
            className="field-input"
            placeholder="Write a brief effort-based note for yourself..."
            value={energyNote}
            onChange={(e) => setEnergyNote(e.target.value)}
            style={{ resize: 'vertical' }}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.85rem' }}>
            <button type="button" className="btn-pill btn-pill-dark" onClick={handleSaveNote}>
              Save locally
            </button>
            {noteSaved && <span style={{ fontSize: '0.8rem', color: '#2a7d56', fontWeight: 600 }}>Saved on-device</span>}
          </div>
        </section>

        {/* Quick Links & Always-On Support */}
        <section className="dash-card col-span-6" aria-label="Support & Next Steps">
          <div>
            <span className="card-label">Support Spaces</span>
            <h3 style={{ margin: '0.4rem 0 0.85rem', fontSize: '1.25rem', fontWeight: 400 }}>
              Reach peers or confidential help anytime
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', marginBottom: '1rem' }}>
              <Link href="/rooms" className="visibility-option" style={{ background: '#f5f9fc' }}>
                <strong>Anonymous Rooms</strong>
                <span>Library, Canteen &amp; Exams</span>
              </Link>
              <Link href="/stories" className="visibility-option" style={{ background: '#f5f9fc' }}>
                <strong>Failure Story Wall</strong>
                <span>Read &amp; share setbacks safely</span>
              </Link>
            </div>
          </div>

          <div className="footer-crisis-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <div className="card-label" style={{ color: '#21499e' }}>24/7 Free Helpline</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 600, marginTop: '0.15rem' }}>
                  Tele-MANAS <a href="tel:14416" style={{ color: '#21499e' }}>14416</a>
                </div>
              </div>
              <a href="tel:14416" className="btn-pill btn-pill-soft">
                Call 14416
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
