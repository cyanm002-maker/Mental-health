/**
 * Client-only vault for personal drafts, Hard-Stop schedules, and effort recaps.
 * Privacy rule: All personal routine data stays on-device (localStorage / IndexedDB)
 * and is never sent to CampusCare servers.
 */

const VAULT_PREFIX = 'campuscare:vault:';

export interface LocalVaultState {
  promptsPaused: boolean;
  hardStopTime: string;
  storyDraft: string;
  energyNote: string;
}

const DEFAULT_STATE: LocalVaultState = {
  promptsPaused: false,
  hardStopTime: '21:30',
  storyDraft: '',
  energyNote: '',
};

export function readVaultState(): LocalVaultState {
  if (typeof window === 'undefined') return DEFAULT_STATE;

  try {
    const raw = window.localStorage.getItem(`${VAULT_PREFIX}state`);
    if (!raw) return DEFAULT_STATE;
    return { ...DEFAULT_STATE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_STATE;
  }
}

export function writeVaultState(partial: Partial<LocalVaultState>): LocalVaultState {
  const next = { ...readVaultState(), ...partial };
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(`${VAULT_PREFIX}state`, JSON.stringify(next));
  }
  return next;
}

export function clearLocalVault(): void {
  if (typeof window === 'undefined') return;

  const keysToRemove: string[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (key?.startsWith(VAULT_PREFIX)) {
      keysToRemove.push(key);
    }
  }
  for (const key of keysToRemove) {
    window.localStorage.removeItem(key);
  }
}
