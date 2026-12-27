import Link from 'next/link';

const STORIES = [
  { tag: 'Exams', text: 'Failed my first thermodynamics midterm and thought I did not belong here. Office hours and cutting late-night cramming turned the semester around.' },
  { tag: 'Placements', text: 'Got rejected after three final rounds in the same month. Taking one weekend completely offline helped me show up calmly for the next one.' },
  { tag: 'Burnout', text: 'Realized my guilt came from endless to-do lists. A 9:30 PM hard stop gave me sleep back and surprisingly better focus.' },
];

export default function StoriesPage() {
  return (
    <section className="subpage-card">
      <div className="card-label">Moderated Community</div>
      <h1 className="auth-heading" style={{ fontSize: 'clamp(2rem, 4vw, 2.8rem)' }}>
        Failure Story Wall
      </h1>
      <p className="auth-sub" style={{ maxWidth: 640 }}>
        Moderated, anonymous stories about exam setbacks, placement rejections, burnout, and practical recovery steps. Submissions are reviewed before publishing.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', margin: '1.5rem 0' }}>
        {STORIES.map((s) => (
          <article key={s.tag} className="dash-card" style={{ background: '#f5f9fc' }}>
            <span className="story-kicker">{s.tag}</span>
            <p style={{ fontSize: '0.95rem', lineHeight: 1.55, color: '#1f2933', margin: '0.75rem 0 0' }}>{s.text}</p>
          </article>
        ))}
      </div>

      <Link href="/dashboard" className="btn-pill btn-pill-dark">
        Open your private reflection dashboard
      </Link>
    </section>
  );
}
