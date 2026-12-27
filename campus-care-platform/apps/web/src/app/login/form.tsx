"use client";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Notice } from "@/components/ui";
import { errText, roleApi, setStaffToken, setStaffUser } from "@/lib/client";
import { DEMO_ACCOUNTS, type Role } from "@/lib/content";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

const ROLES: Record<Role, [string, string]> = {
  student: ["Student, optional", "Only needed to request a counsellor slot"],
  moderator: ["Moderator", "Reviews stories and reports"],
  counsellor: ["Counsellor", "Sees escalated items and slot requests"],
};

export function LoginForm({ asStudent }: { asStudent: boolean }) {
  const router = useRouter();
  const supabaseReady = isSupabaseConfigured();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [role, setRole] = useState<Role>(asStudent ? "student" : "moderator");
  const [emailOrId, setEmailOrId] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setInfo("");

    try {
      const usingDemoId = !emailOrId.includes("@");

      if (supabaseReady && !usingDemoId) {
        const supabase = getSupabaseClient();

        if (mode === "signup") {
          const { data, error } = await supabase.auth.signUp({
            email: emailOrId.trim(),
            password,
            options: { data: { role } },
          });
          if (error) throw new Error(error.message);

          if (data.session?.access_token) {
            setStaffToken(data.session.access_token);
            setStaffUser({ name: data.user?.email ?? emailOrId.trim(), role });
            router.push("/dashboard");
            return;
          }

          setInfo("Account created. Check your email to confirm, then log in.");
          setMode("login");
          setBusy(false);
          return;
        }

        const { data, error } = await supabase.auth.signInWithPassword({
          email: emailOrId.trim(),
          password,
        });
        if (error) throw new Error(error.message);
        if (!data.session?.access_token) {
          throw new Error("No session returned. Confirm your email and try again.");
        }

        const userRole = (data.user?.user_metadata?.role as Role | undefined) ?? role;
        setStaffToken(data.session.access_token);
        setStaffUser({ name: data.user?.email ?? emailOrId.trim(), role: userRole });
        router.push("/dashboard");
        return;
      }

      // Demo account fallback (or when Supabase keys are not yet configured)
      const { token } = await roleApi<{ token: string }>("/api/auth/session", "POST", {
        role,
        loginId: emailOrId,
        code: password,
      });
      setStaffToken(token);
      setStaffUser({ name: emailOrId, role });
      router.push("/dashboard");
    } catch (x) {
      setErr(errText(x));
      setBusy(false);
    }
  }

  function demo() {
    const a = DEMO_ACCOUNTS.find((d) => d.role === role)!;
    setMode("login");
    setEmailOrId(a.loginId);
    setPassword(a.code);
    setErr("");
    setInfo("");
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 pt-10 sm:px-6 md:grid-cols-2 md:gap-16 md:pt-16">
      <div>
        <h1 className="text-4xl font-bold">You probably don&apos;t need to log in</h1>
        <p className="mt-4 text-lg text-slate-700">Rooms, stories and the planner all work without an account.</p>
        <Link href="/rooms" className="btn btn-primary mt-6 min-h-13 px-6 text-lg">
          Continue anonymously <ArrowRight size={20} aria-hidden />
        </Link>
        <section className="mt-10" aria-labelledby="wall">
          <h2 id="wall" className="text-xl font-bold">The wall between the two</h2>
          <div className="mt-4 grid grid-cols-[1fr_auto_1fr] text-[0.95rem]">
            <div className="rounded-l-panel bg-sage-100 p-4">
              <strong>Anonymous side</strong>
              <p className="mt-1">Rooms, stories, Mood Buddy. A random code for this tab.</p>
            </div>
            <div aria-hidden className="w-1.5 bg-slate-900" />
            <div className="rounded-r-panel bg-slate-100 p-4">
              <strong>Login side</strong>
              <p className="mt-1">Moderation and slot requests. A separate Supabase session, sent only there.</p>
            </div>
          </div>
          <p className="mt-4 text-slate-700">
            Our database has no link from an account to an anonymous session. Moderators see what was written, not who wrote it.
          </p>
        </section>
      </div>

      <form onSubmit={submit} className="panel h-fit space-y-5 p-6 sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-2xl font-bold">{mode === "login" ? "Login" : "Sign up"}</h2>
          <div className="flex gap-1.5" role="group" aria-label="Auth mode">
            <button
              type="button"
              aria-pressed={mode === "login"}
              onClick={() => { setMode("login"); setErr(""); setInfo(""); }}
              className="chip"
            >
              Log in
            </button>
            <button
              type="button"
              aria-pressed={mode === "signup"}
              onClick={() => { setMode("signup"); setErr(""); setInfo(""); }}
              className="chip"
            >
              Sign up
            </button>
          </div>
        </div>

        {!supabaseReady && (
          <Notice>
            Supabase keys are not configured yet in <code>.env.local</code>. Add{" "}
            <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
            for real email login/signup, or use a demo account below.
          </Notice>
        )}

        <fieldset>
          <legend className="mb-2 font-semibold">I am a</legend>
          <div className="grid gap-2">
            {(Object.keys(ROLES) as Role[]).map((r) => (
              <label
                key={r}
                className={`flex items-center gap-3 rounded-ctl border px-3 py-2.5 ${
                  role === r ? "border-sage-600 bg-sage-100" : "border-line"
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  checked={role === r}
                  onChange={() => { setRole(r); setErr(""); setInfo(""); }}
                  className="size-4 accent-sage-600"
                />
                <span>
                  <span className="block font-semibold">{ROLES[r][0]}</span>
                  <span className="block text-sm text-slate-700">{ROLES[r][1]}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block font-semibold">
          {supabaseReady ? "Email" : role === "student" ? "Email or Student ID" : "Email or Staff ID"}
          <input
            className="field mt-1 font-normal"
            required
            type={mode === "signup" ? "email" : "text"}
            placeholder={supabaseReady ? "you@campus.edu" : "you@campus.edu or demo ID"}
            autoComplete="email"
            autoCapitalize="none"
            value={emailOrId}
            onChange={(e) => setEmailOrId(e.target.value)}
          />
        </label>

        <label className="block font-semibold">
          Password
          <input
            className="field mt-1 font-normal"
            required
            minLength={6}
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {info && <Notice>{info}</Notice>}
        {err && <p role="alert" className="text-terra-800">{err}</p>}

        <button className="btn btn-primary w-full" disabled={busy}>
          {busy ? "Checking..." : mode === "signup" ? "Create account" : "Log in"}
        </button>

        <p className="border-t border-line pt-4 text-sm text-slate-700">
          Trying without Supabase?{" "}
          <button type="button" className="font-semibold underline underline-offset-4" onClick={demo}>
            Fill in the {role} demo account
          </button>
        </p>
      </form>
    </div>
  );
}
