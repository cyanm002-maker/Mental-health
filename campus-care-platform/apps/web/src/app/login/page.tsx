'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import type { VisibilityMode } from '@campuscare/shared-contracts';
import { writeVaultState } from '@/lib/localVault';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visibility, setVisibility] = useState<VisibilityMode>('anonymous');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setStatus('');

    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          preferredVisibility: visibility,
        }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {
          message?: string;
        };
        setError(body.message ?? 'Sign-in failed.');
        return;
      }

      const data = (await res.json()) as {
        user: { displayName: string; defaultVisibility: VisibilityMode };
      };

      writeVaultState({
        visibilityMode: data.user.defaultVisibility,
        authDisplayName: data.user.displayName,
      });
      setStatus(
        `Signed in as ${data.user.displayName} (default visibility: ${data.user.defaultVisibility}).`,
      );
    } catch {
      setError('Unable to reach the CampusCare API.');
    }
  }

  return (
    <section style={{ maxWidth: '520px' }}>
      <h1>Sign In or Continue Anonymously</h1>

      <div
        style={{
          padding: '0.75rem 1rem',
          background: '#f6f8fa',
          border: '1px solid #d0d7de',
          borderRadius: '6px',
          marginBottom: '1rem',
        }}
      >
        <strong>Privacy Disclosure:</strong> Signing in is optional. Even when
        you sign in, choosing <strong>Anonymous</strong> mints a separate,
        unlinked ephemeral token—your account ID is never attached to anonymous
        room messages or stories.
      </div>

      <p>
        <Link href="/q/library">
          <strong>Continue anonymously (Zero-Login QR Entry) &rarr;</strong>
        </Link>
      </p>

      <form
        onSubmit={handleSubmit}
        style={{ display: 'grid', gap: '0.75rem', marginTop: '1rem' }}
      >
        <label>
          Campus Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ display: 'block', width: '100%', marginTop: '0.25rem' }}
          />
        </label>

        <label>
          Password
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ display: 'block', width: '100%', marginTop: '0.25rem' }}
          />
        </label>

        <fieldset style={{ border: '1px solid #d0d7de', padding: '0.75rem' }}>
          <legend>Default Visibility Mode</legend>
          <label style={{ display: 'block', marginBottom: '0.35rem' }}>
            <input
              type="radio"
              name="visibility"
              value="anonymous"
              checked={visibility === 'anonymous'}
              onChange={() => setVisibility('anonymous')}
            />{' '}
            Anonymous (recommended for peer rooms &amp; stories)
          </label>
          <label style={{ display: 'block' }}>
            <input
              type="radio"
              name="visibility"
              value="visible"
              checked={visibility === 'visible'}
              onChange={() => setVisibility('visible')}
            />{' '}
            Visible (opt-in display name / staff role)
          </label>
        </fieldset>

        <button type="submit">Sign In</button>
      </form>

      {status && <p style={{ color: '#1a7f37' }}>{status}</p>}
      {error && <p style={{ color: '#cf222e' }}>{error}</p>}
    </section>
  );
}
