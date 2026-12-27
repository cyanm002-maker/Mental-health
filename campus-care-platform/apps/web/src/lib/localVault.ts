import type { VisibilityMode } from '@campuscare/shared-contracts';

/**
 * Client-only vault for personal drafts, Hard-Stop schedules, visibility mode,
 * mood check-ins, and effort recaps.
 * Privacy rule: All personal routine data stays on-device (localStorage)
 * and is never sent to CampusCare servers.
 */

const VAULT_PREFIX = 'campuscare:vault:';

export interface LocalVaultState {
  promptsPaused: boolean;
  visibilityMode: VisibilityMode;
  hardStopTime: string;
  storyDraft: string;
  energyNote: string;
  authDisplayName: string;
  authEmail: string;
  isAuthenticatedPreview: boolean;
  selectedMood: string;
  completedHabits: string[];
}

const DEFAULT_STATE: LocalVaultState = {
  promptsPaused: false,
  visibilityMode: 'anonymous',
  hardStopTime: '21:30',
  storyDraft: '',
  energyNote: '',
  authDisplayName: '',
  authEmail: '',
  isAuthenticatedPreview: false,
  selectedMood: 'steady',
  completedHabits: ['water', 'screen-break'],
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
    window.dispatchEvent(new Event('campuscare:vault-updated'));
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
  window.dispatchEvent(new Event('campuscare:vault-updated'));
}
