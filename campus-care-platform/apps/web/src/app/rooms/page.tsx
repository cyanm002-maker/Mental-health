import Link from 'next/link';

const ROOMS = [
  { name: 'Library Check-In', desc: 'Quiet late-evening accountability without pressure.', slug: 'library' },
  { name: 'Canteen Breather', desc: 'Light conversation and short resets between lectures.', slug: 'canteen' },
  { name: 'Exam Season Support', desc: 'Anonymous check-ins for study strain and pacing.', slug: 'exams' },
  { name: 'Placements & Career', desc: 'Honest encouragement through interviews and waiting.', slug: 'placements' },
];

export default function RoomsPage() {
  return (
    <section className="subpage-card">
      <div className="card-label">Zero-Login Peer Support</div>
      <h1 className="auth-heading" style={{ fontSize: 'clamp(2rem, 4vw, 2.8rem)' }}>
        Anonymous Topic Rooms &amp; Mood Buddy
      </h1>
      <p className="auth-sub" style={{ maxWidth: 640 }}>
        Connect using an ephemeral anonymous session token from <code>POST /api/sessions/anonymous</code>. Your email and identity are never linked.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginTop: '1.5rem' }}>
        {ROOMS.map((room) => (
          <Link key={room.slug} href={`/q/${room.slug}`} className="visibility-option" style={{ background: '#f5f9fc', padding: '1.25rem', borderRadius: '20px' }}>
            <strong style={{ fontSize: '1.05rem', marginBottom: '0.35rem' }}>{room.name}</strong>
            <span style={{ fontSize: '0.84rem' }}>{room.desc}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
