'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, type FormEvent } from 'react';
import type { VisibilityMode } from '@campuscare/shared-contracts';
import { FloatingGlassBubbles } from '@/components/VisualArt/FloatingGlassBubbles';
import { writeVaultState } from '@/lib/localVault';
import {
  isSupabaseConfigured,
  signUpWithSupabaseOrPreview,
} from '@/lib/supabase';

function computeStrength(pw: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { score: 25, label: 'Weak', color: '#c43e4f' };
  if (score === 2) return { score: 52, label: 'Fair', color: '#cf8b2c' };
  if (score === 3) return { score: 78, label: 'Strong', color: '#3b6ad4' };
  return { score: 100, label: 'Very strong', color: '#2a7d56' };
}

export default function SignUpPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [visibility, setVisibility] = useState<VisibilityMode>('anonymous');
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(true);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const supabaseLive = isSupabaseConfigured();
  const strength = useMemo(() => computeStrength(password), [password]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setStatus('');

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please double-check both fields.');
      return;
    }

    if (!acceptedPrivacy) {
      setError('Please acknowledge the non-clinical peer support disclosure to continue.');
      return;
    }

    setLoading(true);
    try {
      const result = await signUpWithSupabaseOrPreview({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        preferredVisibility: visibility,
      });

      if (!result.ok) {
        setError(result.message);
        return;
      }

      writeVaultState({
        visibilityMode: result.visibility ?? visibility,
        authDisplayName: result.displayName ?? fullName.trim(),
        authEmail: result.email ?? email.trim(),
        isAuthenticatedPreview: true,
      });

      setStatus(result.message);
      window.setTimeout(() => router.push('/dashboard'), 550);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-shell" aria-label="Create a CampusCare account">
      {/* Left atmospheric glass art panel */}
      <div className="auth-art-panel">
        <div className="auth-art-canvas">
          <FloatingGlassBubbles />
        </div>

        <div className="auth-art-overlay" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="tag-pill" style={{ background: 'rgba(255,255,255,0.82)' }}>
            Optional Account
          </span>
          <span className={`supabase-badge${supabaseLive ? '' : ' preview'}`}>
            <span className="support-dot" style={{ background: supabaseLive ? '#2a7d56' : '#3b6ad4' }} />
            {supabaseLive ? 'Supabase Cloud Connected' : 'Frontend Preview · Supabase Ready'}
          </span>
        </div>

        <div className="auth-art-overlay auth-art-card">
          <div className="card-label" style={{ marginBottom: '0.35rem', color: '#28529e' }}>
            What you get
          </div>
          <h2 style={{ margin: '0 0 0.65rem', fontSize: '1.45rem', fontWeight: 400, letterSpacing: '-0.03em' }}>
            Steady routines, private by design.
          </h2>
          <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.84rem', lineHeight: 1.65, color: '#455468' }}>
            <li>Personal mood &amp; effort-over-outcome dashboard</li>
            <li>On-device Hard-Stop schedule &amp; breathing resets</li>
            <li>Instant switch to anonymous mode anytime</li>
          </ul>
        </div>
      </div>

      {/* Right serene signup form */}
      <div className="auth-form-panel">
        <div className="card-label">Start your program</div>
        <h1 className="auth-heading">Create your CampusCare account</h1>
        <p className="auth-sub">
          Prefer not to register?{' '}
          <Link href="/q/canteen" style={{ color: '#3b6ad4', fontWeight: 500 }}>
            Jump straight in anonymously &rarr;
          </Link>
        </p>

        <form onSubmit={handleSubmit}>
          <div className="field-group">
            <label htmlFor="signup-name" className="field-label">
              Full name or chosen alias
            </label>
            <input
              id="signup-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              className="field-input"
              placeholder="e.g. Ananya or Quiet Cedar"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="signup-email" className="field-label">
              Campus or personal email
            </label>
            <input
              id="signup-email"
              type="email"
              required
              autoComplete="email"
              className="field-input"
              placeholder="you@university.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="field-group">
              <label htmlFor="signup-password" className="field-label">
                Password
              </label>
              <div className="field-input-wrap">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className="field-input"
                  placeholder="Min. 8 chars"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ paddingRight: '3.6rem' }}
                />
                <button
                  type="button"
                  className="field-toggle-btn"
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {password.length > 0 && (
                <div>
                  <div className="strength-bar">
                    <div
                      className="strength-fill"
                      style={{ width: `${strength.score}%`, background: strength.color }}
                    />
                  </div>
                  <span style={{ fontSize: '0.7rem', color: strength.color, fontWeight: 600 }}>
                    {strength.label}
                  </span>
                </div>
              )}
            </div>

            <div className="field-group">
              <label htmlFor="signup-confirm" className="field-label">
                Confirm password
              </label>
              <input
                id="signup-confirm"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                className="field-input"
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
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
                <span>Recommended &mdash; unlinked peer token</span>
              </button>
              <button
                type="button"
                className={`visibility-option${visibility === 'visible' ? ' selected' : ''}`}
                onClick={() => setVisibility('visible')}
              >
                <strong>Visible Alias</strong>
                <span>Show your chosen alias</span>
              </button>
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', fontSize: '0.78rem', color: '#535f6b', marginBottom: '1.25rem', cursor: 'pointer', lineHeight: 1.45 }}>
            <input
              type="checkbox"
              checked={acceptedPrivacy}
              onChange={(e) => setAcceptedPrivacy(e.target.checked)}
              style={{ marginTop: 2 }}
            />
            I understand CampusCare offers peer support &amp; routine balance tools, not clinical diagnosis or emergency therapy.
          </label>

          <button
            type="submit"
            disabled={loading}
            className="btn-pill btn-pill-dark"
            style={{ width: '100%', padding: '0.85rem 1.25rem', fontSize: '0.94rem' }}
          >
            <span>{loading ? 'Creating account...' : 'Create account'}</span>
            {!loading && <span className="btn-dot" aria-hidden="true" />}
          </button>
        </form>

        {error && <div className="alert-box alert-error">{error}</div>}
        {status && <div className="alert-box alert-success">{status}</div>}

        <p style={{ margin: '1.4rem 0 0', fontSize: '0.86rem', color: '#535f6b', textAlign: 'center' }}>
          Already have an account?{' '}
          <Link href="/signin" style={{ color: '#3b6ad4', fontWeight: 600 }}>
            Sign in
          </Link>
        </p>
      </div>
    </section>
  );
}
