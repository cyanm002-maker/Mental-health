import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { ControlDrawer } from '@/components/ControlDrawer/ControlDrawer';
import { SiteFooter } from '@/components/SiteFooter/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader/SiteHeader';
import { SupportHubBar } from '@/components/SupportHubBar/SupportHubBar';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'CampusCare — Calm Minds & Academic–Social Balance',
  description:
    'A serene student mental health platform with anonymous peer support, Failure Story Wall, on-device hard-stop routines, and Supabase-ready sign-in.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SupportHubBar />
        <div className="app-shell">
          <SiteHeader />
          <main>{children}</main>
          <SiteFooter />
        </div>
        <ControlDrawer />
      </body>
    </html>
  );
}
