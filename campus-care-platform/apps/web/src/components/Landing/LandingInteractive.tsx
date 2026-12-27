'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { PillarArtwork, type PillarArtVariant } from '@/components/VisualArt/PillarArtwork';

const PILLAR_CARDS: {
  href: string;
  kicker: string;
  title: string;
  subtitle: string;
  variant: PillarArtVariant;
}[] = [
  {
    href: '/rooms',
    kicker: 'Anonymous',
    title: 'Peer Support Rooms',
    subtitle: 'Drop in via campus QR with zero sign-up.',
    variant: 'botanical',
  },
  {
    href: '/stories',
    kicker: 'Moderated',
    title: 'Failure Story Wall',
    subtitle: 'Real exam setbacks & gentle recoveries.',
    variant: 'warm',
  },
  {
    href: '/balance',
    kicker: 'On-Device',
    title: 'Hard-Stop Routines',
    subtitle: 'Protect evenings from burnout & guilt.',
    variant: 'ceramic',
  },
  {
    href: '/dashboard',
    kicker: 'Daily Flow',
    title: 'Guided Stillness',
    subtitle: 'Mood check-ins, breathing & effort recaps.',
    variant: 'stillness',
  },
];

export function PillarCarousel() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragState = useRef({ startX: 0, scrollLeft: 0, moved: false });

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    // Let native touch scrolling handle momentum & vertical page scroll on phones
    if (e.pointerType === 'touch') return;
    const el = trackRef.current;
    if (!el) return;
    setIsDragging(true);
    dragState.current = {
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'touch' || !isDragging || !trackRef.current) return;
    const dx = e.clientX - dragState.current.startX;
    if (Math.abs(dx) > 5) dragState.current.moved = true;
    trackRef.current.scrollLeft = dragState.current.scrollLeft - dx * 1.25;
  }

  function endDrag() {
    setIsDragging(false);
  }

  function scrollByCard(direction: number) {
    trackRef.current?.scrollBy({ left: direction * 320, behavior: 'smooth' });
  }

  return (
    <div>
      <div className="carousel-header">
        <div className="drag-hint-pill">
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            aria-label="Scroll cards left"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', padding: '0 2px' }}
          >
            &lsaquo;
          </button>
          <span>Drag</span>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            aria-label="Scroll cards right"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', padding: '0 2px' }}
          >
            &rsaquo;
          </button>
        </div>
        <span style={{ fontSize: '0.82rem', color: '#768390' }}>
          Four gentle pathways &mdash; explore at your own pace
        </span>
      </div>

      <div
        ref={trackRef}
        className={`pillar-track${isDragging ? ' dragging' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
      >
        {PILLAR_CARDS.map((card) => (
          <Link
            key={card.title}
            href={card.href}
            className="pillar-card"
            draggable={false}
            onClick={(e) => {
              if (dragState.current.moved) e.preventDefault();
            }}
          >
            <div className="pillar-art-bg">
              <PillarArtwork variant={card.variant} />
            </div>

            <div className="pillar-card-top">
              <span className="pillar-kicker">{card.kicker}</span>
              <span className="pillar-arrow" aria-hidden="true">&#8599;</span>
            </div>

            <div className="pillar-card-bottom">
              <div>
                <h3>{card.title}</h3>
                <p>{card.subtitle}</p>
              </div>
              <span className="pillar-dots" aria-hidden="true">&hellip;</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

const BREATH_PHASES = [
  { label: 'Inhale gently', seconds: 4, scale: 1.2 },
  { label: 'Hold softly', seconds: 7, scale: 1.26 },
  { label: 'Exhale slowly', seconds: 8, scale: 0.92 },
] as const;

const DEFAULT_PHASE = BREATH_PHASES[0];

export function BreathingGuideTrigger({
  variant = 'dark',
  label = 'Open 4-7-8 breathing reset',
}: {
  variant?: 'dark' | 'light';
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(DEFAULT_PHASE.seconds);

  useEffect(() => {
    if (!open) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        setPhaseIdx((curr) => {
          const nextIdx = (curr + 1) % BREATH_PHASES.length;
          return nextIdx;
        });
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open]);

  useEffect(() => {
    if (secondsLeft === 0) {
      setSecondsLeft((BREATH_PHASES[phaseIdx] ?? DEFAULT_PHASE).seconds);
    }
  }, [secondsLeft, phaseIdx]);

  const phase = BREATH_PHASES[phaseIdx] ?? DEFAULT_PHASE;

  return (
    <>
      <button
        type="button"
        className={`play-fab${variant === 'light' ? ' play-fab-light' : ''}`}
        aria-label={label}
        onClick={() => {
          setPhaseIdx(0);
          setSecondsLeft(DEFAULT_PHASE.seconds);
          setOpen(true);
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M8 5.5v13l10.5-6.5L8 5.5z" />
        </svg>
      </button>

      {open && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Guided 4-7-8 Breathing Reset"
          onClick={() => setOpen(false)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="card-label" style={{ marginBottom: '0.4rem' }}>
              Guided Stillness &middot; 4-7-8 Reset
            </div>
            <h3 style={{ margin: '0 0 1.4rem', fontSize: '1.6rem', fontWeight: 400, letterSpacing: '-0.03em' }}>
              Take one slow minute.
            </h3>

            <div
              className="breathing-ring"
              style={{
                width: 190,
                height: 190,
                transform: `scale(${phase.scale})`,
              }}
            >
              <div style={{ fontSize: '2.5rem', fontWeight: 400, letterSpacing: '-0.04em', color: '#1b3e82' }}>
                {secondsLeft || phase.seconds}
              </div>
              <div style={{ fontSize: '0.86rem', color: '#33538f', fontWeight: 500 }}>
                {phase.label}
              </div>
            </div>

            <p style={{ fontSize: '0.86rem', color: '#535f6b', margin: '1.5rem 0 1.25rem', lineHeight: 1.5 }}>
              Follow the ring: breathe in through your nose for 4 seconds, hold for 7, and exhale slowly for 8.
            </p>

            <div style={{ display: 'flex', gap: '0.65rem', justifyContent: 'center' }}>
              <Link href="/dashboard" className="btn-pill btn-pill-dark" onClick={() => setOpen(false)}>
                Open Dashboard
              </Link>
              <button type="button" className="btn-pill" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
