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
  useRoleToken,
  useStaffUser,
} from "@/lib/client";

export default function DashboardPage() {
  const router = useRouter();
  const hasRole = useRoleToken();
  const staffUser = useStaffUser();
  const [verified, setVerified] = useState<{ role: string; loginId: string } | null>(null);
  const [apiErr, setApiErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!hasRole) {
      setLoading(false);
      return;
    }
    roleApi<{ role: string; loginId: string }>("/api/auth/session")
      .then((res) => {
        setVerified(res);
        setStaffUser({ name: res.loginId, role: res.role });
        setApiErr("");
      })
      .catch((e) => {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          setStaffToken(null);
        } else {
          setApiErr(errText(e));
        }
      })
      .finally(() => setLoading(false));
  }, [hasRole]);

  async function handleLogout() {
    await roleApi("/api/auth/session", "DELETE").catch(() => {});
    setStaffToken(null);
    router.push("/login");
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 pt-12 sm:px-6">
        <p className="text-slate-600">Loading your dashboard...</p>
      </div>
    );
  }

  if (!hasRole) {
    return (
      <div className="mx-auto max-w-lg px-4 pt-16 text-center">
        <h1 className="text-3xl font-bold">You are not logged in</h1>
        <p className="mt-3 text-slate-700">
          Sign in to see your dashboard, or continue anonymously into peer rooms and stories.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/login" className="btn btn-primary">Go to login</Link>
          <Link href="/rooms" className="btn btn-line">Continue anonymously</Link>
        </div>
      </div>
    );
  }

  const displayName = verified?.loginId ?? staffUser?.name ?? "User";
  const role = verified?.role ?? staffUser?.role ?? "student";
  const isStaff = role === "moderator" || role === "counsellor";

  return (
    <div className="mx-auto max-w-5xl px-4 pt-10 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-sage-600">
            Signed in as {role}
          </p>
          <h1 className="mt-1 text-4xl font-bold text-sage-800">
            Welcome, {displayName}
          </h1>
          <p className="mt-2 text-slate-700">
            Your account stays separate from anonymous peer rooms and stories.
          </p>
        </div>
        <button onClick={handleLogout} className="btn btn-line">
          Log out
        </button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {isStaff && (
          <Link href="/mod" className="panel p-6 hover:border-sage-600">
            <h2 className="text-xl font-bold">
              {role === "counsellor" ? "Counsellor queue" : "Moderation queue"}
            </h2>
            <p className="mt-2 text-slate-700">
              Review flagged posts, escalated items, and student slot requests.
            </p>
          </Link>
        )}

        <Link href="/resources" className="panel p-6 hover:border-sage-600">
          <h2 className="text-xl font-bold">Campus counsellors &amp; slots</h2>
          <p className="mt-2 text-slate-700">
            Browse campus support hours or request a confidential counsellor slot.
          </p>
        </Link>

        <Link href="/balance" className="panel p-6 hover:border-sage-600">
          <h2 className="text-xl font-bold">Balance &amp; Hard-Stop</h2>
          <p className="mt-2 text-slate-700">
            Manage your on-device energy plan and daily hard-stop time.
          </p>
        </Link>

        <Link href="/rooms" className="panel p-6 hover:border-sage-600">
          <h2 className="text-xl font-bold">Anonymous topic rooms</h2>
          <p className="mt-2 text-slate-700">
            Enter peer spaces with a separate, unlinked anonymous session.
          </p>
        </Link>
      </div>

      <div className="mt-8 space-y-4">
        {apiErr && <Notice tone="terra">{apiErr}</Notice>}
        <Notice>
          Your name ({displayName}) is never attached to messages or stories you post in anonymous rooms.
        </Notice>
      </div>
    </div>
  );
}
