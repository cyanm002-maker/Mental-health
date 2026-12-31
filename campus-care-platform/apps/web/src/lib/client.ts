"use client";
import { useCallback, useMemo, useSyncExternalStore } from "react";

/* ---------- On-device preferences (theme) ---------- */

const EVENT = "cc-local";
const memory = new Map<string, string>();

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}
function write(key: string, raw: string | null) {
  try {
    if (raw === null) localStorage.removeItem(key);
    else localStorage.setItem(key, raw);
  } catch {
    if (raw === null) memory.delete(key);
    else memory.set(key, raw);
  }
  window.dispatchEvent(new Event(EVENT));
}
function subscribe(fn: () => void) {
  window.addEventListener(EVENT, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener("storage", fn);
  };
}
function parse<T>(raw: string | null, initial: T): T {
  if (raw === null) return initial;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return initial;
  }
}

export type ThemeId = "sage" | "ocean" | "sand" | "lavender" | "midnight";
export const THEME_OPTIONS: readonly { id: ThemeId; label: string; swatch: string }[] = [
  { id: "sage", label: "Sage", swatch: "#2c4435" },
  { id: "ocean", label: "Ocean", swatch: "#1e4358" },
  { id: "sand", label: "Warm Sand", swatch: "#5f341b" },
  { id: "lavender", label: "Lavender", swatch: "#3d305c" },
  { id: "midnight", label: "Midnight", swatch: "#141a1e" },
];

export type Prefs = { theme: ThemeId };
const PREFS: Prefs = { theme: "sage" };

export function usePrefs() {
  const raw = useSyncExternalStore(subscribe, () => read("cc.prefs"), () => null);
  const value = useMemo(() => parse(raw, PREFS), [raw]);
  const set = useCallback((next: Prefs) => {
    write("cc.prefs", JSON.stringify(next));
  }, []);
  return [value, set] as const;
}

export function useMounted() {
  return useSyncExternalStore(() => () => {}, () => true, () => false);
}

/* ---------- Auth session storage & API helper ---------- */

const tab = new Map<string, string>();
function tabGet(k: string) {
  try {
    return sessionStorage.getItem(k);
  } catch {
    return tab.get(k) ?? null;
  }
}
function tabSet(k: string, v: string | null) {
  try {
    if (v === null) sessionStorage.removeItem(k);
    else sessionStorage.setItem(k, v);
  } catch {
    if (v === null) tab.delete(k);
    else tab.set(k, v);
  }
  window.dispatchEvent(new Event(EVENT));
}

export const useRoleToken = () =>
  useSyncExternalStore(subscribe, () => !!tabGet("role"), () => false);

export type StaffUser = { name: string; role: string };
export const setStaffUser = (u: StaffUser | null) =>
  tabSet("roleUser", u ? JSON.stringify(u) : null);

export function useStaffUser(): StaffUser | null {
  const raw = useSyncExternalStore(subscribe, () => tabGet("roleUser"), () => null);
  return useMemo(() => parse<StaffUser | null>(raw, null), [raw]);
}

export const setStaffToken = (t: string | null) => {
  tabSet("role", t);
  if (t === null) tabSet("roleUser", null);
};

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function roleApi<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const token = tabGet("role");
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("We could not reach the server. Please try again.", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error ?? "Something went wrong. Please try again.", res.status);
  }
  return data as T;
}

export const errText = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong. Please try again.";
