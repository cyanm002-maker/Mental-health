"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Notice } from "@/components/ui";
import {
  ApiError,
  errText,
  roleApi,
  setStaffToken,
  setStaffUser,
  useMounted,
  useRoleToken,
  useStaffUser,
} from "@/lib/client";

export default function DashboardPage() {
  const router = useRouter();
  const mounted = useMounted();
  const hasRole = useRoleToken();
  const staffUser = useStaffUser();
  const [verified, setVerified] = useState<{ role: string; loginId: string } | null>(null);
  const [apiErr, setApiErr] = useState("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!hasRole) return;
    let active = true;

    Promise.resolve().then(() => {
      if (active) setChecking(true);
    });

    roleApi<{ role: string; loginId: string }>("/api/auth/session")
      .then((res) => {
        if (!active) return;
        setVerified(res);
        setStaffUser({ name: res.loginId, role: res.role });
        setApiErr("");
      })
      .catch((e) => {
        if (!active) return;
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          setStaffToken(null);
        } else {
          setApiErr(errText(e));
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [hasRole]);

  async function handleLogout() {
    await roleApi("/api/auth/session", "DELETE").catch(() => {});
    setStaffToken(null);
    router.push("/login");
  }

  if (!mounted || (hasRole && checking && !verified && !staffUser)) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-16 sm:px-6">
        <p className="text-slate-600">Loading session...</p>
      </div>
    );
  }

  if (!hasRole) {
    return (
      <div className="mx-auto max-w-md px-4 pt-20 text-center">
        <h1 className="text-3xl font-bold text-sage-800">You are not logged in</h1>
        <p className="mt-3 text-slate-700">
          Sign in to access your protected dashboard.
        </p>
        <div className="mt-6">
          <Link href="/login" className="btn btn-primary">
            Go to login
          </Link>
        </div>
      </div>
    );
  }

  const email = verified?.loginId ?? staffUser?.name ?? "Unknown user";
  const role = verified?.role ?? staffUser?.role ?? "student";

  return (
    <div className="mx-auto max-w-2xl px-4 pt-14 sm:px-6">
      <div className="panel space-y-6 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
          <div>
            <p className="text-sm font-semibold tracking-wide text-sage-600 uppercase">
              Protected Dashboard
            </p>
            <h1 className="mt-1 text-3xl font-bold text-sage-800">Signed in</h1>
          </div>
          <button type="button" onClick={handleLogout} className="btn btn-line">
            Log out
          </button>
        </div>

        <dl className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-ctl bg-sage-100 p-4">
            <dt className="text-xs font-semibold tracking-wide text-sage-600 uppercase">
              Email / Login ID
            </dt>
            <dd className="mt-1 font-semibold break-all text-slate-900">{email}</dd>
          </div>
          <div className="rounded-ctl bg-slate-100 p-4">
            <dt className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
              Role
            </dt>
            <dd className="mt-1 font-semibold text-slate-900 capitalize">{role}</dd>
          </div>
        </dl>

        {apiErr && <Notice tone="terra">{apiErr}</Notice>}
      </div>
    </div>
  );
}
