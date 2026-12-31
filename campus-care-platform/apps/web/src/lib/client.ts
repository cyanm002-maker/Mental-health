"use client";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { Story } from "./content";

/* ---------- On-device storage ---------- */

const EVENT = "cc-local";
const memory = new Map<string, string>(); // used when the browser blocks storage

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

/** State that lives only in this browser. `initial` must be a stable reference. */
export function useLocal<T>(key: string, initial: T) {
  const raw = useSyncExternalStore(subscribe, () => read(key), () => null);
  const value = useMemo(() => parse(raw, initial), [raw, initial]);
  const set = useCallback(
    (next: T | null | ((prev: T) => T)) => {
      const v = typeof next === "function" ? (next as (p: T) => T)(parse(read(key), initial)) : next;
      write(key, v === null ? null : JSON.stringify(v));
    },
    [key, initial],
  );
  return [value, set, raw !== null] as const;
}

function keys() {
  try {
    return Object.keys(localStorage).filter((k) => k.startsWith("cc."));
  } catch {
    return [...memory.keys()];
  }
}
export function useLocalKeys() {
  const joined = useSyncExternalStore(
    subscribe,
    () => keys().sort().map((k) => `${k}\t${read(k)?.length ?? 0}`).join("\n"),
    () => "",
  );
  return joined ? joined.split("\n").map((l) => ({ key: l.split("\t")[0], size: Number(l.split("\t")[1]) })) : [];
}
export function clearLocal(prefix = "cc.") {
  const found = keys().filter((k) => k.startsWith(prefix));
  found.forEach((k) => write(k, null));
  return found.length;
}

export type ThemeId = "sage" | "ocean" | "sand" | "lavender" | "midnight";
export const THEME_OPTIONS: readonly { id: ThemeId; label: string; swatch: string }[] = [
  { id: "sage", label: "Sage", swatch: "#2c4435" },
  { id: "ocean", label: "Ocean", swatch: "#1e4358" },
  { id: "sand", label: "Warm Sand", swatch: "#5f341b" },
  { id: "lavender", label: "Lavender", swatch: "#3d305c" },
  { id: "midnight", label: "Midnight", swatch: "#141a1e" },
];

export type Prefs = {
  pausePrompts: boolean;
  hideFeeds: boolean;
  theme: ThemeId;
  nudgeBaseline?: boolean;
  nudgeMicro?: boolean;
  nudgeHardStop?: boolean;
};
const PREFS: Prefs = {
  pausePrompts: false,
  hideFeeds: false,
  theme: "sage",
  nudgeBaseline: true,
  nudgeMicro: true,
  nudgeHardStop: true,
};
export const usePrefs = () => useLocal<Prefs>("cc.prefs", PREFS);

const NO_STORIES: Story[] = [];
export const useVault = () => useLocal<Story[]>("cc.vault", NO_STORIES);

export function useMounted() {
  return useSyncExternalStore(() => () => {}, () => true, () => false);
}

/* ---------- Sessions: two tokens that never travel together ---------- */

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
export const useHasAnon = () => useSyncExternalStore(subscribe, () => !!tabGet("anon"), () => false);
export const useRoleToken = () => useSyncExternalStore(subscribe, () => !!tabGet("role"), () => false);
export const hasRoleToken = () => !!tabGet("role");
export type StaffUser = { name: string; role: string };
export const setStaffUser = (u: StaffUser | null) => tabSet("roleUser", u ? JSON.stringify(u) : null);
export function useStaffUser(): StaffUser | null {
  const raw = useSyncExternalStore(subscribe, () => tabGet("roleUser"), () => null);
  return useMemo(() => parse<StaffUser | null>(raw, null), [raw]);
}
export const setStaffToken = (t: string | null) => {
  tabSet("role", t);
  if (t === null) tabSet("roleUser", null);
};

export class ApiError extends Error {
  constructor(message: string, public status: number, public retryAfter?: number) {
    super(message);
  }
}
async function call<T>(token: string | null, url: string, method = "GET", body?: unknown): Promise<T> {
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
    throw new ApiError("We could not reach the server. Your words are still here.", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? "Something went wrong. Please try again.", res.status, data.retryAfter);
  return data as T;
}

/** Peer spaces. Only ever sends the anonymous token. */
export async function peerApi<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  if (method === "POST") await joinAnon();
  try {
    return await call<T>(tabGet("anon"), url, method, body);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) tabSet("anon", null);
    throw e;
  }
}
export async function joinAnon() {
  if (tabGet("anon")) return;
  const { token } = await call<{ token: string }>(null, "/api/sessions/anon", "POST");
  tabSet("anon", token);
}
export async function forgetAnon() {
  await call(tabGet("anon"), "/api/sessions/anon", "DELETE");
  tabSet("anon", null);
}
/** Role areas. Only ever sends the role token. */
export const roleApi = <T,>(url: string, method = "GET", body?: unknown) =>
  call<T>(tabGet("role"), url, method, body);

export function quickExit() {
  tabSet("anon", null);
  tabSet("role", null);
  window.location.replace("https://en.wikipedia.org/wiki/Main_Page");
}

/* ---------- Small helpers ---------- */

export const errText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");

export function useCooldown() {
  const [until, setUntil] = useState(0);
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!until) return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLeft(s);
      if (!s) setUntil(0);
    }, 250);
    return () => clearInterval(t);
  }, [until]);
  const start = useCallback((secs: number) => {
    setLeft(secs);
    setUntil(Date.now() + secs * 1000);
  }, []);
  return [left, start] as const;
}

export function timeAgo(iso: string) {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const el = document.createElement("textarea");
    el.value = text;
    el.style.position = "fixed";
    el.style.opacity = "0";
    (document.querySelector("dialog[open]") ?? document.body).appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    el.remove();
    return ok;
  }
}
