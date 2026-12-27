import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="subpage-card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
      <div className="card-label">404 &middot; Page not found</div>
      <h1 className="auth-heading" style={{ marginTop: '0.6rem' }}>
        This path seems quiet right now.
      </h1>
      <p className="auth-sub" style={{ margin: '0.5rem auto 1.5rem', maxWidth: 460 }}>
        Let&apos;s bring you back to the calm homepage or straight into your dashboard.
      </p>
      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link href="/" className="btn-pill btn-pill-dark">
          Back home
        </Link>
        <Link href="/dashboard" className="btn-pill">
          Open Dashboard
        </Link>
      </div>
    </section>
  );
}
