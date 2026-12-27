import Link from 'next/link';
import {
  BreathingGuideTrigger,
  PillarCarousel,
} from '@/components/Landing/LandingInteractive';
import { HeroNeuralOrb } from '@/components/VisualArt/HeroNeuralOrb';
import { PillarArtwork } from '@/components/VisualArt/PillarArtwork';

const STUDENT_STORIES = [
  {
    kicker: 'Peer Support Room',
    quote: 'Out of every wellness app I tried, dropping into an anonymous room before midterms felt the most genuinely calm.',
    name: 'Anonymous Maple',
    meta: '2nd Year Engineering',
    initials: 'AM',
  },
  {
    kicker: 'Hard-Stop Routine',
    quote: 'Setting a quiet 9:30 PM hard stop gave me my evenings back without the guilt of leaving tabs open.',
    name: 'Riya K.',
    meta: 'Final Year Design',
    initials: 'RK',
  },
  {
    kicker: 'Failure Story Wall',
    quote: 'Reading honest placement rejections reminded me that one rough week does not define my whole degree.',
    name: 'Anonymous Cedar',
    meta: '3rd Year Economics',
    initials: 'AC',
  },
  {
    kicker: 'Daily Check-In',
    quote: 'My mood and sleep steadied noticeably after just ten days of tracking effort instead of only exam outcomes.',
    name: 'Kabir M.',
    meta: 'Postgrad Research',
    initials: 'KM',
  },
];

const MARQUEE_PHRASES = [
  'FREE 24/7 TELE-MANAS HELPLINE: 14416',
  'ANONYMOUS BY DEFAULT',
  'NO CAMPUS EMAIL REQUIRED',
  'ON-DEVICE HARD-STOP PLANNER',
  'MODERATED FAILURE STORY WALL',
  'SUPABASE-READY AUTH FLOW',
];

export default function HomePage() {
  return (
    <div>
      {/* 1. HERO CANVAS */}
      <section className="hero-frame" aria-label="CampusCare Hero">
        <div className="hero-canvas-layer">
          <HeroNeuralOrb />
        </div>

        <div className="hero-top-row">
          <Link href="/dashboard" className="hero-mini-card">
            <div className="hero-mini-thumb">
              <PillarArtwork variant="stillness" />
              <span className="hero-mini-badge">1</span>
            </div>
            <p className="hero-mini-caption">
              Stay grounded with <strong>Campus + Care</strong>
            </p>
          </Link>

          <div className="hero-status-chip">
            <span className="support-dot" aria-hidden="true" />
            <span>Zero-login &amp; anonymous ready</span>
          </div>
        </div>

        <div className="hero-bottom-row">
          <div className="hero-headline-panel">
            <div className="hero-tag-row">
              <span className="tag-pill tag-pill-accent">Mental Health</span>
              <span className="tag-pill">Calm academic&ndash;social balance</span>
            </div>
            <h1 className="hero-title">
              Calm Minds
              <br />
              and Real Balance
            </h1>
            <div className="hero-actions">
              <Link href="/signup" className="btn-pill btn-pill-dark">
                <span>Start program</span>
                <span className="btn-dot" aria-hidden="true" />
              </Link>
              <Link href="/signin" className="btn-pill">
                Sign in
              </Link>
              <Link
                href="/q/library"
                style={{
                  fontSize: '0.84rem',
                  color: '#3b6ad4',
                  fontWeight: 500,
                  marginLeft: '0.25rem',
                }}
              >
                Enter anonymously &rarr;
              </Link>
            </div>
          </div>

          <div className="hero-right-glass">
            <h3>Stay steady with CampusCare</h3>
            <p>
              Small daily check-ins, anonymous peer spaces, and on-device hard-stop schedules designed for student life.
            </p>
          </div>
        </div>
      </section>

      {/* 2. DRAG CAROUSEL + MARQUEE + EDITORIAL STATEMENT */}
      <section className="section-white" aria-label="Core Pathways">
        <PillarCarousel />

        <div className="marquee-wrap" aria-hidden="true">
          <div className="marquee-track">
            {[...MARQUEE_PHRASES, ...MARQUEE_PHRASES].map((text, idx) => (
              <span key={idx} className="marquee-item">
                <span>&bull;</span>
                <span>{text}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="editorial-split">
          <p className="editorial-aside">
            Notice hidden routine shifts early, take small low-friction pauses, and reach confidential help whenever you need a steady voice.
          </p>
          <h2 className="editorial-headline">
            Steady routines and lighter days after the first week.
          </h2>
        </div>
      </section>

      {/* 3. CIRCULAR COLLAGE SECTION */}
      <section className="collage-section" aria-label="Community Stories and Guided Resets">
        <h2 className="section-heading">
          Over 250+ student stories &amp; guided resets
        </h2>
        <p className="section-sub">
          Tap the center button for a quiet 4-7-8 breathing cycle, or step into the moderated Failure Story Wall.
        </p>

        <div className="collage-grid">
          <div className="collage-orb collage-orb-md">
            <PillarArtwork variant="warm" />
          </div>
          <div className="collage-orb collage-orb-sm">
            <PillarArtwork variant="ceramic" />
          </div>
          <div className="collage-orb collage-orb-lg">
            <div style={{ position: 'absolute', inset: 0 }}>
              <PillarArtwork variant="stillness" />
            </div>
            <div style={{ position: 'relative', zIndex: 2 }}>
              <BreathingGuideTrigger variant="dark" label="Start guided breathing preview" />
            </div>
          </div>
          <div className="collage-orb collage-orb-sm">
            <PillarArtwork variant="botanical" />
          </div>
          <div className="collage-orb collage-orb-md">
            <div style={{ position: 'absolute', inset: 0 }}>
              <PillarArtwork variant="warm" />
            </div>
            <Link
              href="/stories"
              className="btn-pill"
              style={{ position: 'relative', zIndex: 2, fontSize: '0.76rem', padding: '0.45rem 0.9rem' }}
            >
              Read stories
            </Link>
          </div>
        </div>
      </section>

      {/* 4. TILTED TESTIMONIALS / STORIES SECTION */}
      <section className="testimonials-section" aria-label="What students say">
        <div style={{ textAlign: 'center' }}>
          <h2 className="section-heading">What students say</h2>
        </div>

        <div className="tilted-row">
          {STUDENT_STORIES.map((story) => (
            <article key={story.name} className="story-tilt-card">
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="story-kicker">{story.kicker}</span>
                  <span className="story-quote-mark" aria-hidden="true">&rdquo;</span>
                </div>
                <p className="story-quote-text">{story.quote}</p>
              </div>
              <div className="story-author">
                <div className="story-avatar" aria-hidden="true">{story.initials}</div>
                <div>
                  <div className="story-author-name">{story.name}</div>
                  <div className="story-author-meta">{story.meta}</div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 5. SOFT SAGE GUIDED STILLNESS SECTION */}
      <section className="sage-section" aria-label="Guided Stillness">
        <div className="sage-eyebrow">Guided Stillness</div>
        <h2 className="section-heading" style={{ maxWidth: 520 }}>
          Video Guided Check-Ins
        </h2>
        <p className="section-sub">
          Pair gentle breathing resets with your private on-device Hard-Stop schedule inside the CampusCare dashboard.
        </p>

        <div className="sage-ring-wrap">
          <div className="sage-ring-inner">
            <div style={{ position: 'absolute', inset: 0 }}>
              <PillarArtwork variant="botanical" />
            </div>
            <div style={{ position: 'relative', zIndex: 2 }}>
              <BreathingGuideTrigger variant="light" label="Play guided stillness check-in" />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/dashboard" className="btn-pill btn-pill-dark">
            <span>Open Dashboard</span>
            <span className="btn-dot" aria-hidden="true" />
          </Link>
          <Link href="/signup" className="btn-pill">
            Create free account
          </Link>
        </div>
      </section>
    </div>
  );
}
