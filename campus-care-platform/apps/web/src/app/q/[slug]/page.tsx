import Link from 'next/link';

interface QrEntryPageProps {
  params: Promise<{ slug: string }>;
}

export default async function QrEntryPage({ params }: QrEntryPageProps) {
  const { slug } = await params;

  return (
    <section className="subpage-card">
      <div className="card-label">Zero-Login QR Entry</div>
      <h1 className="auth-heading" style={{ fontSize: 'clamp(2rem, 4vw, 2.8rem)' }}>
        QR Check-In: {slug}
      </h1>
      <p className="auth-sub" style={{ maxWidth: 600 }}>
        You entered anonymously via the <strong>{slug}</strong> campus QR point. No account or personal details are required.
      </p>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <Link href={`/rooms?entry=${encodeURIComponent(slug)}`} className="btn-pill btn-pill-dark">
          Continue to {slug} Room
        </Link>
        <Link href="/dashboard" className="btn-pill">
          Open Dashboard
        </Link>
      </div>
    </section>
  );
}
