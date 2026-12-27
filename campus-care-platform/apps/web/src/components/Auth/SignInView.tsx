'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { VisibilityMode } from '@campuscare/shared-contracts';
import { FloatingGlassBubbles } from '@/components/VisualArt/FloatingGlassBubbles';
import { writeVaultState } from '@/lib/localVault';
import {
  isSupabaseConfigured,
  signInWithSupabaseOrPreview,
} from '@/lib/supabase';

export function SignInView() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [visibility, setVisibility] = useState<VisibilityMode>('anonymous');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const supabaseLive = isSupabaseConfigured();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setStatus('');
    setLoading(true);

    try {
      const result = await signInWithSupabaseOrPreview({
        email: email.trim(),
        password,
        preferredVisibility: visibility,
      });

      if (!result.ok) {
        setError(result.message);
        return;
      }

      if (rememberMe || result.mode === 'preview') {
        writeVaultState({
          visibilityMode: result.visibility ?? visibility,
          authDisplayName: result.displayName ?? 'Student',
          authEmail: result.email ?? email.trim(),
          isAuthenticatedPreview: true,
        });
      }

      setStatus(result.message);
      window.setTimeout(() => router.push('/dashboard'), 450);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-shell" aria-label="Sign in to CampusCare">
      {/* Left atmospheric glass art panel */}
      <div className="auth-art-panel">
        <div className="auth-art-canvas">
          <FloatingGlassBubbles />
        </div>

        <div className="auth-art-overlay" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="tag-pill" style={{ background: 'rgba(255,255,255,0.82)' }}>
            Split-Identity Privacy
          </span>
          <span className={`supabase-badge${supabaseLive ? '' : ' preview'}`}>
            <span className="support-dot" style={{ background: supabaseLive ? '#2a7d56' : '#3b6ad4' }} />
            {supabaseLive ? 'Supabase Cloud Connected' : 'Frontend Preview · Supabase Ready'}
          </span>
        </div>

        <div className="auth-art-overlay auth-art-card">
          <div className="card-label" style={{ marginBottom: '0.35rem', color: '#28529e' }}>
            Quiet assurance
          </div>
          <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.45rem', fontWeight: 400, letterSpacing: '-0.03em' }}>
            Your identity never touches anonymous rooms.
          </h2>
          <p style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.5, color: '#455468' }}>
            Signing in is optional. Choose <strong>Anonymous</strong> below to keep peer spaces on an unlinked ephemeral token while your dashboard tracks routines locally.
          </p>
        </div>
      </div>

      {/* Right clean sign-in form */}
      <div className="auth-form-panel">
        <div className="card-label">Welcome back</div>
        <h1 className="auth-heading">Sign in to your calm space</h1>
        <p className="auth-sub">
          Access your routine dashboard, or{' '}
          <Link href="/q/library" style={{ color: '#3b6ad4', fontWeight: 500 }}>
            continue anonymously via QR &rarr;
          </Link>
        </p>

        <form onSubmit={handleSubmit}>
          <div className="field-group">
            <label htmlFor="signin-email" className="field-label">
              Email address
            </label>
            <input
              id="signin-email"
              type="email"
              required
              autoComplete="email"
              className="field-input"
              placeholder="you@university.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="signin-password" className="field-label">
                Password
              </label>
              <span style={{ fontSize: '0.74rem', color: '#768390' }}>Min. 8 characters</span>
            </div>
            <div className="field-input-wrap">
              <input
                id="signin-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="current-password"
                className="field-input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingRight: '4.2rem' }}
              />
              <button
                type="button"
                className="field-toggle-btn"
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <div className="field-label" style={{ marginBottom: '0.45rem' }}>
              Default Visibility Mode
            </div>
            <div className="visibility-grid">
              <button
                type="button"
                className={`visibility-option${visibility === 'anonymous' ? ' selected' : ''}`}
                onClick={() => setVisibility('anonymous')}
              >
                <strong>Anonymous</strong>
                <span>Recommended for peer rooms &amp; stories</span>
              </button>
              <button
                type="button"
                className={`visibility-option${visibility === 'visible' ? ' selected' : ''}`}
                onClick={() => setVisibility('visible')}
              >
                <strong>Visible Alias</strong>
                <span>Opt-in display name or staff role</span>
              </button>
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', color: '#535f6b', marginBottom: '1.25rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
            />
            Remember my preferences on this device
          </label>

          <button
            type="submit"
            disabled={loading}
            className="btn-pill btn-pill-dark"
            style={{ width: '100%', padding: '0.85rem 1.25rem', fontSize: '0.94rem' }}
          >
            <span>{loading ? 'Signing in...' : 'Sign in'}</span>
            {!loading && <span className="btn-dot" aria-hidden="true" />}
          </button>
        </form>

        {error && <div className="alert-box alert-error">{error}</div>}
        {status && <div className="alert-box alert-success">{status}</div>}

        <p style={{ margin: '1.4rem 0 0', fontSize: '0.86rem', color: '#535f6b', textAlign: 'center' }}>
          New to CampusCare?{' '}
          <Link href="/signup" style={{ color: '#3b6ad4', fontWeight: 600 }}>
            Create an account
          </Link>
        </p>
      </div>
    </section>
  );
}
