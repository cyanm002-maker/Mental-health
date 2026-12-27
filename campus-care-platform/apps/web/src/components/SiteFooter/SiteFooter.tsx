import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div>
          <Link href="/" className="brand-mark" style={{ marginBottom: '0.75rem', display: 'inline-flex' }}>
            <span>Campus</span>
            <span className="brand-plus" aria-hidden="true">+</span>
            <span>Care</span>
          </Link>
          <p style={{ margin: '0.5rem 0 0', fontSize: '0.86rem', lineHeight: 1.58, color: '#535f6b', maxWidth: 320 }}>
            A serene, privacy-first student mental health and academic&ndash;social balance platform built around zero-login peer support and on-device routines.
          </p>
        </div>

        <div className="footer-col">
          <h4>Platform</h4>
          <Link href="/">Home</Link>
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/signin">Sign In</Link>
          <Link href="/signup">Sign Up</Link>
        </div>

        <div className="footer-col">
          <h4>Support Spaces</h4>
          <Link href="/rooms">Anonymous Rooms</Link>
          <Link href="/stories">Failure Story Wall</Link>
          <Link href="/balance">Hard-Stop Planner</Link>
          <Link href="/q/library">Library QR Entry</Link>
        </div>

        <div className="footer-crisis-box">
          <div className="card-label" style={{ color: '#21499e', marginBottom: '0.4rem' }}>
            Always Reachable &middot; 24/7
          </div>
          <div style={{ fontSize: '1.35rem', fontWeight: 500, letterSpacing: '-0.02em', marginBottom: '0.2rem' }}>
            Tele-MANAS <a href="tel:14416" style={{ color: '#21499e', fontWeight: 600 }}>14416</a>
          </div>
          <p style={{ margin: 0, fontSize: '0.78rem', lineHeight: 1.45, color: '#425574' }}>
            Free, multilingual mental health helpline across India. Or dial <strong>1800-891-4416</strong> anytime.
          </p>
        </div>
      </div>

      <div className="footer-bottom">
        <span>&copy; {new Date().getFullYear()} CampusCare. Frontend ready for Supabase Cloud integration.</span>
        <span>Non-clinical peer support &mdash; does not diagnose or replace emergency care.</span>
      </div>
    </footer>
  );
}
