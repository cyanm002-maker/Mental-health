"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import {
  roleApi,
  setStaffToken,
  THEME_OPTIONS,
  usePrefs,
  useRoleToken,
  useStaffUser,
  type ThemeId,
} from "@/lib/client";

export function Shell({ children }: { children: ReactNode }) {
  const [prefs] = usePrefs();

  useEffect(() => {
    const theme = prefs.theme ?? "sage";
    if (theme === "sage") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }, [prefs.theme]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="btn btn-primary fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0"
      >
        Skip to content
      </a>
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <footer className="mt-16 border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-slate-600 sm:px-6">
          <p className="font-semibold text-slate-900">CampusCare</p>
          <p>Auth starter with Supabase Auth &amp; session handling.</p>
        </div>
      </footer>
    </div>
  );
}

function Header() {
  const path = usePathname();
  const router = useRouter();
  const hasRole = useRoleToken();
  const staffUser = useStaffUser();
  const [prefs, setPrefs] = usePrefs();

  const cur = (href: string) => (path === href ? ("page" as const) : undefined);

  async function handleLogout() {
    await roleApi("/api/auth/session", "DELETE").catch(() => {});
    setStaffToken(null);
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas">
      <div className="mx-auto flex h-16 max-w-5xl items-center gap-2 px-4 sm:px-6">
        <Link
          href="/"
          className="mr-auto rounded-ctl text-xl font-bold tracking-tight text-sage-800"
        >
          CampusCare
        </Link>

        <label className="sr-only" htmlFor="theme-select">
          Theme
        </label>
        <select
          id="theme-select"
          value={prefs.theme ?? "sage"}
          onChange={(e) => setPrefs({ ...prefs, theme: e.target.value as ThemeId })}
          aria-label="Theme color"
          className="min-h-10 rounded-ctl border border-line bg-paper px-2.5 text-sm font-medium text-slate-700"
        >
          {THEME_OPTIONS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>

        {!hasRole ? (
          <Link
            href="/login"
            aria-current={cur("/login")}
            className="flex min-h-10 items-center rounded-ctl px-3 text-sm font-semibold text-slate-700 hover:bg-sage-100 aria-[current=page]:bg-sage-200 aria-[current=page]:text-sage-800"
          >
            Log in
          </Link>
        ) : (
          <>
            <Link
              href="/dashboard"
              aria-current={cur("/dashboard")}
              className="flex min-h-10 items-center rounded-ctl px-3 text-sm font-semibold text-sage-800 hover:bg-sage-100 aria-[current=page]:bg-sage-200"
            >
              {staffUser?.name ? staffUser.name.split("@")[0] : "Dashboard"}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-10 items-center rounded-ctl px-3 text-sm font-medium text-slate-700 hover:bg-sage-100"
            >
              Log out
            </button>
          </>
        )}
      </div>
    </header>
  );
}
