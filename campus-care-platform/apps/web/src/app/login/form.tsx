"use client";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { errText, roleApi, setStaffToken } from "@/lib/client";
import { DEMO_ACCOUNTS, type Role } from "@/lib/content";

const ROLES: Record<Role, [string, string]> = {
  moderator: ["Moderator", "Reviews stories and reports"],
  counsellor: ["Counsellor", "Sees escalated items and slot requests"],
  student: ["Student, optional", "Only needed to request a counsellor slot"],
};

export function LoginForm({ asStudent }: { asStudent: boolean }) {
  const router = useRouter();
  const [role, setRole] = useState<Role>(asStudent ? "student" : "moderator");
  const [loginId, setLoginId] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const { token } = await roleApi<{ token: string }>("/api/auth/session", "POST", { role, loginId, code });
      setStaffToken(token);
      router.push(role === "student" ? "/resources" : "/mod");
    } catch (x) { setErr(errText(x)); setBusy(false); }
  }
  function demo() {
    const a = DEMO_ACCOUNTS.find((d) => d.role === role)!;
    setLoginId(a.loginId);
    setCode(a.code);
    setErr("");
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 pt-10 sm:px-6 md:grid-cols-2 md:gap-16 md:pt-16">
      <div>
        <h1 className="text-4xl font-bold">You probably don&apos;t need to log in</h1>
        <p className="mt-4 text-lg text-slate-700">Rooms, stories and the planner all work without an account.</p>
        <Link href="/rooms" className="btn btn-primary mt-6 min-h-13 px-6 text-lg">Continue anonymously <ArrowRight size={20} aria-hidden /></Link>
        <section className="mt-10" aria-labelledby="wall">
          <h2 id="wall" className="text-xl font-bold">The wall between the two</h2>
          <div className="mt-4 grid grid-cols-[1fr_auto_1fr] text-[0.95rem]">
            <div className="rounded-l-panel bg-sage-100 p-4"><strong>Anonymous side</strong><p className="mt-1">Rooms, stories, Mood Buddy. A random code for this tab.</p></div>
            <div aria-hidden className="w-1.5 bg-slate-900" />
            <div className="rounded-r-panel bg-slate-100 p-4"><strong>Login side</strong><p className="mt-1">Moderation and slot requests. A separate code, sent only there.</p></div>
          </div>
          <p className="mt-4 text-slate-700">Our database has no link from an account to an anonymous session. Moderators see what was written, not who wrote it.</p>
        </section>
      </div>
      <form onSubmit={submit} className="panel h-fit space-y-5 p-6 sm:p-8">
        <h2 className="text-2xl font-bold">Login</h2>
        <fieldset>
          <legend className="mb-2 font-semibold">I am a</legend>
          <div className="grid gap-2">
            {(Object.keys(ROLES) as Role[]).map((r) => (
              <label key={r} className={`flex items-center gap-3 rounded-ctl border px-3 py-2.5 ${role === r ? "border-sage-600 bg-sage-100" : "border-line"}`}>
                <input type="radio" name="role" checked={role === r} onChange={() => { setRole(r); setLoginId(""); setCode(""); setErr(""); }} className="size-4 accent-sage-600" />
                <span><span className="block font-semibold">{ROLES[r][0]}</span><span className="block text-sm text-slate-700">{ROLES[r][1]}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block font-semibold">{role === "student" ? "Student ID" : "Staff ID"}<input className="field mt-1 font-normal" required autoComplete="username" autoCapitalize="none" value={loginId} onChange={(e) => setLoginId(e.target.value)} /></label>
        <label className="block font-semibold">Access code<input className="field mt-1 font-normal" required type="password" autoComplete="current-password" value={code} onChange={(e) => setCode(e.target.value)} /></label>
        {err && <p role="alert" className="text-terra-800">{err}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Checking" : "Log in"}</button>
        <p className="border-t border-line pt-4 text-sm text-slate-700">Trying the prototype? <button type="button" className="font-semibold underline underline-offset-4" onClick={demo}>Fill in the {role} demo account</button></p>
      </form>
    </div>
  );
}
