'use client';

import { useEffect, useState } from 'react';
import {
  clearLocalVault,
  readVaultState,
  writeVaultState,
} from '@/lib/localVault';

export function ControlDrawer() {
  const [open, setOpen] = useState(false);
  const [promptsPaused, setPromptsPaused] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    setPromptsPaused(readVaultState().promptsPaused);
  }, []);

  function togglePrompts() {
    const next = writeVaultState({ promptsPaused: !promptsPaused });
    setPromptsPaused(next.promptsPaused);
    setStatusMessage(
      next.promptsPaused ? 'Check-in prompts paused.' : 'Check-in prompts active.',
    );
  }

  function handleClearLocalState() {
    clearLocalVault();
    setPromptsPaused(false);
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
              <strong>Zero-login server sessions:</strong> Ephemeral tokens are
              never linked to campus emails, student IDs, or raw IP addresses.
            </li>
          </ul>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" onClick={togglePrompts}>
              {promptsPaused ? 'Resume Check-in Prompts' : 'Pause Check-in Prompts'}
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
