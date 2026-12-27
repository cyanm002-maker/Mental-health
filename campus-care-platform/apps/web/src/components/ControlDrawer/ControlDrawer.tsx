'use client';

import { useEffect, useState } from 'react';
import type { VisibilityMode } from '@campuscare/shared-contracts';
import {
  clearLocalVault,
  readVaultState,
  writeVaultState,
} from '@/lib/localVault';

export function ControlDrawer() {
  const [open, setOpen] = useState(false);
  const [promptsPaused, setPromptsPaused] = useState(false);
  const [visibilityMode, setVisibilityMode] =
    useState<VisibilityMode>('anonymous');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const sync = () => {
      const state = readVaultState();
      setPromptsPaused(state.promptsPaused);
      setVisibilityMode(state.visibilityMode);
    };
    sync();
    window.addEventListener('campuscare:vault-updated', sync);
    return () => window.removeEventListener('campuscare:vault-updated', sync);
  }, []);

  function togglePrompts() {
    const next = writeVaultState({ promptsPaused: !promptsPaused });
    setPromptsPaused(next.promptsPaused);
    setStatusMessage(
      next.promptsPaused
        ? 'Check-in prompts paused on this device.'
        : 'Check-in prompts active again.',
    );
  }

  function handleVisibilityChange(nextMode: VisibilityMode) {
    const next = writeVaultState({ visibilityMode: nextMode });
    setVisibilityMode(next.visibilityMode);
    setStatusMessage(
      next.visibilityMode === 'anonymous'
        ? 'Switched to Anonymous mode (unlinked ephemeral session).'
        : 'Switched to Visible opt-in mode.',
    );
  }

  function handleClearLocalState() {
    clearLocalVault();
    setPromptsPaused(false);
    setVisibilityMode('anonymous');
    setStatusMessage('All on-device drafts, mood logs, and routine state cleared.');
  }

  return (
    <>
      <button
        type="button"
        className="drawer-fab"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: visibilityMode === 'anonymous' ? '#3b6ad4' : '#69845c',
            display: 'inline-block',
          }}
          aria-hidden="true"
        />
        <span>{open ? 'Close privacy' : 'Privacy controls'}</span>
      </button>

      {open && (
        <section
          aria-label="Control and Privacy Drawer"
          className="drawer-panel"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Your Controls &amp; Privacy</h2>
            <button
              type="button"
              className="btn-circle"
              style={{ width: 28, height: 28, fontSize: '0.9rem' }}
              onClick={() => setOpen(false)}
              aria-label="Close privacy controls"
            >
              ×
            </button>
          </div>

          <p style={{ margin: '0 0 0.85rem', fontSize: '0.8rem', lineHeight: 1.48, color: '#535f6b' }}>
            Balance schedules, drafts, and check-ins stay strictly in your browser.
            Anonymous posts use an unlinked ephemeral token &mdash; never tied to your campus email or ID.
          </p>

          <div style={{ marginBottom: '0.9rem' }}>
            <div className="card-label" style={{ marginBottom: '0.45rem' }}>
              Visibility Mode &middot; {visibilityMode === 'anonymous' ? 'Anonymous' : 'Visible'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <button
                type="button"
                className={`visibility-option${visibilityMode === 'anonymous' ? ' selected' : ''}`}
                onClick={() => handleVisibilityChange('anonymous')}
              >
                <strong>Anonymous</strong>
                <span>Unlinked session</span>
              </button>
              <button
                type="button"
                className={`visibility-option${visibilityMode === 'visible' ? ' selected' : ''}`}
                onClick={() => handleVisibilityChange('visible')}
              >
                <strong>Visible</strong>
                <span>Opt-in alias</span>
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn-pill" onClick={togglePrompts} style={{ flex: 1, fontSize: '0.78rem' }}>
              {promptsPaused ? 'Resume prompts' : 'Pause prompts'}
            </button>
            <button
              type="button"
              className="btn-pill"
              onClick={handleClearLocalState}
              style={{ flex: 1, fontSize: '0.78rem', color: '#a83444' }}
            >
              Clear local data
            </button>
          </div>

          {statusMessage && (
            <p className="alert-box alert-success" style={{ marginBottom: 0, marginTop: '0.75rem', fontSize: '0.76rem' }}>
              {statusMessage}
            </p>
          )}
        </section>
      )}
    </>
  );
}
