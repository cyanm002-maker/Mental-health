import Link from 'next/link';

export default function HomePage() {
  return (
    <section>
      <h1>CampusCare</h1>
      <p>
        Anonymous peer support and academic–social balance tools. No sign-up,
        no campus email, and no tracking.
      </p>
      <ul>
        <li>
          <Link href="/q/library">QR Entry: Library Check-In</Link>
        </li>
        <li>
          <Link href="/q/canteen">QR Entry: Canteen Breather</Link>
        </li>
        <li>
          <Link href="/rooms">Browse Anonymous Rooms</Link>
        </li>
        <li>
          <Link href="/stories">Read &amp; Share on the Failure Story Wall</Link>
        </li>
        <li>
          <Link href="/balance">Set Your On-Device Hard-Stop Schedule</Link>
        </li>
      </ul>
    </section>
  );
}
