'use client';

import { useEffect, useState } from 'react';
import { readVaultState, writeVaultState } from '@/lib/localVault';

export default function BalancePage() {
  const [hardStopTime, setHardStopTime] = useState('21:30');
  const [energyNote, setEnergyNote] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const state = readVaultState();
    setHardStopTime(state.hardStopTime);
    setEnergyNote(state.energyNote);
  }, []);

  function handleSave() {
    writeVaultState({ hardStopTime, energyNote });
    setSaved(true);
  }

  return (
    <section>
      <h1>Hard-Stop &amp; Energy Blueprint</h1>
      <p>
        Saved strictly on this device via <code>localVault.ts</code>—never
        uploaded to any server.
      </p>
      <div style={{ display: 'grid', gap: '0.75rem', maxWidth: '420px' }}>
        <label>
          Daily Hard-Stop Time
          <input
            type="time"
            value={hardStopTime}
            onChange={(e) => {
              setHardStopTime(e.target.value);
              setSaved(false);
            }}
            style={{ display: 'block', marginTop: '0.25rem' }}
          />
        </label>
        <label>
          Effort-Over-Outcome Recap / Energy Note
          <textarea
            rows={4}
            value={energyNote}
            onChange={(e) => {
              setEnergyNote(e.target.value);
              setSaved(false);
            }}
            style={{ display: 'block', width: '100%', marginTop: '0.25rem' }}
          />
        </label>
        <button type="button" onClick={handleSave}>
          Save Locally
        </button>
        {saved && <p style={{ color: '#1a7f37' }}>Saved on-device.</p>}
      </div>
    </section>
  );
}
