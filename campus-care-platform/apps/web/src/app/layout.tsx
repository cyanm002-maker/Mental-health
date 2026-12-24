import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ControlDrawer } from '@/components/ControlDrawer/ControlDrawer';
import { SupportHubBar } from '@/components/SupportHubBar/SupportHubBar';

export const metadata: Metadata = {
  title: 'CampusCare — Student Mental Health & Balance',
  description:
    'Zero-login peer support, moderated Failure Story Wall, and on-device academic-social balance tools.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', margin: 0 }}>
        <SupportHubBar />
        <nav
          aria-label="Primary"
          style={{
            display: 'flex',
            gap: '1rem',
            padding: '0.75rem 1rem',
            borderBottom: '1px solid #eaeef2',
          }}
        >
          <Link href="/">Home</Link>
          <Link href="/login">Sign In / Visibility</Link>
          <Link href="/rooms">Rooms</Link>
          <Link href="/stories">Failure Story Wall</Link>
          <Link href="/balance">Balance &amp; Hard-Stop</Link>
          <Link href="/mod">Moderator Queue</Link>
        </nav>
        <main style={{ maxWidth: '880px', margin: '0 auto', padding: '1.5rem 1rem' }}>
          {children}
          <ControlDrawer />
        </main>
      </body>
    </html>
  );
}
