"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRoleToken, useStaffUser } from "@/lib/client";

export function HomeHeroActions() {
  const hasRole = useRoleToken();
  const staffUser = useStaffUser();

  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
      <Link href="/rooms" className="btn btn-primary min-h-13 px-6 text-lg">
        Enter anonymously <ArrowRight size={20} aria-hidden />
      </Link>
      {hasRole ? (
        <Link href="/dashboard" className="btn-text text-base">
          Go to dashboard{staffUser?.name ? ` (${staffUser.name.split("@")[0]})` : ""}
        </Link>
      ) : (
        <Link href="/login" className="btn-text text-base">
          Login
        </Link>
      )}
    </div>
  );
}
