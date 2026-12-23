import Link from 'next/link';

interface QrEntryPageProps {
  params: Promise<{ slug: string }>;
}

export default async function QrEntryPage({ params }: QrEntryPageProps) {
  const { slug } = await params;

  return (
    <section>
      <h1>QR Check-In: {slug}</h1>
      <p>
        You entered anonymously via the <strong>{slug}</strong> campus QR
        point. No account or personal details are required.
      </p>
      <p>
        <Link href={`/rooms?entry=${encodeURIComponent(slug)}`}>
          Continue to {slug} Room
        </Link>
      </p>
    </section>
  );
}
