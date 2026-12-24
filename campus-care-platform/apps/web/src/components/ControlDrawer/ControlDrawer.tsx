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
    const state = readVaultState();
    setPromptsPaused(state.promptsPaused);
    setVisibilityMode(state.visibilityMode);
  }, []);

  function togglePrompts() {
    const next = writeVaultState({ promptsPaused: !promptsPaused });
    setPromptsPaused(next.promptsPaused);
    setStatusMessage(
      next.promptsPaused
        ? 'Check-in prompts paused.'
        : 'Check-in prompts active.',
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
    setStatusMessage('All on-device drafts and routine state cleared.');
  }

  return (
    <div style={{ marginTop: '1.5rem' }}>
      <button type="button" onClick={() => setOpen((v) => !v)}>
        {open ? 'Close Control & Privacy Drawer' : 'Control & Privacy Drawer'}
      </button>

      {open && (
        <section
          aria-label="Control and Privacy Drawer"
          style={{
            marginTop: '0.75rem',
            padding: '1rem',
            border: '1px solid #d0d7de',
            borderRadius: '6px',
          }}
        >
          <h2 style={{ marginTop: 0 }}>Your Controls &amp; Privacy</h2>
          <ul>
            <li>
              <strong>On-device only:</strong> Balance schedules, drafts, and
              energy notes stay in your browser.
            </li>
            <li>
              <strong>Split identity:</strong> Anonymous posts use an unlinked
              ephemeral token—never tied to your campus email, student ID, or
              raw IP.
            </li>
          </ul>

          <div style={{ marginBottom: '0.75rem' }}>
            <strong>Current Visibility:</strong>{' '}
            <span>{visibilityMode === 'anonymous' ? 'Anonymous' : 'Visible'}</span>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.4rem' }}>
              <button
                type="button"
                onClick={() => handleVisibilityChange('anonymous')}
                disabled={visibilityMode === 'anonymous'}
              >
                Use Anonymous Mode
              </button>
              <button
                type="button"
                onClick={() => handleVisibilityChange('visible')}
                disabled={visibilityMode === 'visible'}
              >
                Use Visible Mode
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" onClick={togglePrompts}>
              {promptsPaused
                ? 'Resume Check-in Prompts'
                : 'Pause Check-in Prompts'}
            </button>
            <button type="button" onClick={handleClearLocalState}>
              Clear All Local State
            </button>
          </div>
          {statusMessage && (
            <p style={{ marginBottom: 0, color: '#0969da' }}>{statusMessage}</p>
          )}
        </section>
      )}
    </div>
  );
}
