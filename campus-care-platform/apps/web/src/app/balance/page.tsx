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
    <section className="subpage-card">
      <div className="card-label">On-Device Routine</div>
      <h1 className="auth-heading" style={{ fontSize: 'clamp(2rem, 4vw, 2.8rem)' }}>
        Hard-Stop &amp; Energy Blueprint
      </h1>
      <p className="auth-sub" style={{ maxWidth: 600 }}>
        Saved strictly on this device via <code>localVault.ts</code> &mdash; never uploaded to any server.
      </p>

      <div style={{ display: 'grid', gap: '1rem', maxWidth: '480px' }}>
        <div className="field-group">
          <label htmlFor="hard-stop-input" className="field-label">Daily Hard-Stop Time</label>
          <input
            id="hard-stop-input"
            type="time"
            className="field-input"
            value={hardStopTime}
            onChange={(e) => {
              setHardStopTime(e.target.value);
              setSaved(false);
            }}
          />
        </div>
        <div className="field-group">
          <label htmlFor="energy-note-input" className="field-label">Effort-Over-Outcome Recap / Energy Note</label>
          <textarea
            id="energy-note-input"
            rows={5}
            className="field-input"
            value={energyNote}
            onChange={(e) => {
              setEnergyNote(e.target.value);
              setSaved(false);
            }}
          />
        </div>
        <div>
          <button type="button" className="btn-pill btn-pill-dark" onClick={handleSave}>
            Save Locally
          </button>
        </div>
        {saved && <p className="alert-box alert-success" style={{ margin: 0 }}>Saved on-device.</p>}
      </div>
    </section>
  );
}
