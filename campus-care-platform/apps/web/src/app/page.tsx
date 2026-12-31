import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 pt-20 pb-16 text-center sm:px-6">
      <p className="text-sm font-semibold tracking-wide text-sage-600 uppercase">
        CampusCare
      </p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight text-sage-800 sm:text-5xl">
        Sign in to get started
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-slate-700">
        A minimal starter wired with Supabase Auth, role-based sessions, and theme support.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/login" className="btn btn-primary min-h-12 px-6 text-base">
          Log in / Sign up <ArrowRight size={18} aria-hidden />
        </Link>
        <Link href="/dashboard" className="btn btn-line min-h-12 px-6 text-base">
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}
