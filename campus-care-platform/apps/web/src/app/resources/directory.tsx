"use client";
import { Copy, Phone, Printer } from "lucide-react";
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { useShell } from "@/components/shell";
import { Dialog } from "@/components/ui";
import { ApiError, copyText, errText, hasRoleToken, roleApi, setStaffToken, useMounted } from "@/lib/client";
import { HELPLINE, RESOURCES, ROOMS, type Resource, type SlotRequest } from "@/lib/content";

const LANGS = [...new Set(RESOURCES.flatMap((r) => r.languages))].sort();

function openNow(r: Resource) {
  const ist = new Date(Date.now() + 5.5 * 3600_000);
  const t = ist.getUTCHours() + ist.getUTCMinutes() / 60;
  return r.hours.some((h) => h.days.includes(ist.getUTCDay()) && t >= h.from && t < h.to);
}

export function Directory() {
  const { toast } = useShell();
  const mounted = useMounted();
  const [kind, setKind] = useState("all");
  const [mode, setMode] = useState("");
  const [lang, setLang] = useState("");
  const [now, setNow] = useState(false);
  const [student, setStudent] = useState(false);
  const [requests, setRequests] = useState<SlotRequest[]>([]);
  const [tick, setTick] = useState(0);
  const [ask, setAsk] = useState<Resource | null>(null);

  useEffect(() => {
    if (!hasRoleToken()) return;
    let live = true;
    roleApi<{ role: string }>("/api/auth/session").then(async (me) => {
      if (me.role !== "student") return;
      const d = await roleApi<{ requests: SlotRequest[] }>("/api/slots");
      if (live) { setStudent(true); setRequests(d.requests); }
    }).catch(() => live && setStudent(false));
    return () => { live = false; };
  }, [tick]);

  const list = RESOURCES.filter((r) => (kind === "all" || r.kind === kind) && (!mode || r.mode.some((m) => m === mode)) && (!lang || r.languages.includes(lang)) && (!now || openNow(r)));

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
      <h1 className="max-w-2xl text-4xl font-bold sm:text-5xl">People you can talk to</h1>

      <section aria-label="Tele-MANAS helpline" className="mt-8 grid items-center gap-6 rounded-panel bg-slate-900 p-6 text-white sm:p-9 md:grid-cols-[1fr_auto]">
        <div>
          <h2 className="text-xl font-bold">Tele-MANAS, India&apos;s mental health helpline</h2>
          <p className="mt-1 text-6xl font-bold tracking-tight sm:text-7xl">{HELPLINE.number}</p>
          <p className="mt-3 max-w-prose text-slate-200">Free, 24 hours a day. Choose your language and a trained counsellor answers. If it does not connect, try {HELPLINE.alt}. In immediate danger, call {HELPLINE.emergency}.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-1">
          <a href={`tel:${HELPLINE.number}`} className="btn bg-white px-6 text-slate-900 hover:bg-sage-100"><Phone size={18} aria-hidden /> Call {HELPLINE.number}</a>
          <button className="btn border-white px-6 hover:bg-white/15" onClick={async () => toast((await copyText(HELPLINE.number)) ? `Copied ${HELPLINE.number}` : `Copying is blocked here. The number is ${HELPLINE.number}`)}><Copy size={17} aria-hidden /> Copy number</button>
        </div>
      </section>

      {student && (
        <section className="mt-6 rounded-panel bg-slate-100 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold">You are signed in as a student on this page</h2>
            <button className="btn-text" onClick={async () => { await roleApi("/api/auth/session", "DELETE").catch(() => {}); setStaffToken(null); setStudent(false); }}>Sign out</button>
          </div>
          <p className="text-slate-700">Slot requests carry your student ID to the counsellor. Rooms and stories never see it.</p>
          {requests.length > 0 && <ul className="mt-3 divide-y divide-slate-200">{requests.map((r) => <li key={r.id} className="flex flex-wrap justify-between gap-2 py-2"><span>{RESOURCES.find((x) => x.id === r.resourceId)?.name}, {r.preferred.toLowerCase()}</span><strong>{r.status === "requested" ? "Waiting for the desk" : "Seen, they will contact you"}</strong></li>)}</ul>}
        </section>
      )}

      <h2 className="mt-12 text-3xl font-bold">On campus</h2>
      <p className="mt-2 text-slate-600">Sample directory. Your college adds its own people and hours.</p>
      <div className="mt-5 flex flex-wrap items-center gap-2 border-y border-line py-3">
        <div role="group" aria-label="Type" className="flex flex-wrap gap-2">{[["all", "Everyone"], ["counsellor", "Counsellors and advisers"], ["peer", "Peer hours"]].map(([v, l]) => <button key={v} className="chip" aria-pressed={kind === v} onClick={() => setKind(v)}>{l}</button>)}</div>
        <button className="chip" aria-pressed={now} onClick={() => setNow(!now)}>Open now</button>
        <select aria-label="How you meet" className="min-h-10 rounded-ctl border border-[#8b958f] bg-paper px-3" value={mode} onChange={(e) => setMode(e.target.value)}><option value="">Any way of meeting</option>{["In person", "Phone", "Video"].map((m) => <option key={m}>{m}</option>)}</select>
        <select aria-label="Language" className="min-h-10 rounded-ctl border border-[#8b958f] bg-paper px-3" value={lang} onChange={(e) => setLang(e.target.value)}><option value="">Any language</option>{LANGS.map((l) => <option key={l}>{l}</option>)}</select>
      </div>

      {!list.length && <div className="py-12 text-center"><h3 className="text-xl font-bold">{now ? "Nobody matching is open right now" : "Nobody matches all of those"}</h3><p className="mt-2 text-slate-700">Tele-MANAS is open at any hour on {HELPLINE.number}.</p><button className="btn btn-line mt-4" onClick={() => { setKind("all"); setMode(""); setLang(""); setNow(false); }}>Clear filters</button></div>}
      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((r) => {
          const open = mounted && openNow(r);
          return (
            <article key={r.id} className="panel flex flex-col p-6">
              <div className="flex items-start justify-between gap-3"><div><h3 className="text-xl font-bold">{r.name}</h3><p className="text-slate-600">{r.role}</p></div>{open && <span className="shrink-0 rounded-full bg-sage-200 px-2.5 py-1 text-[0.8rem] font-semibold text-sage-800">Open now</span>}</div>
              <p className="mt-4">{r.goodFor}</p>
              <dl className="mt-4 mb-5 grid grid-cols-[5.5rem_1fr] gap-y-1.5 text-[0.95rem] [&_dt]:text-slate-600">
                <dt>Hours</dt><dd>{r.hoursLabel}</dd><dt>Where</dt><dd>{r.where}</dd><dt>How</dt><dd>{r.mode.join(", ")}</dd><dt>Speaks</dt><dd>{r.languages.join(", ")}</dd><dt>Contact</dt><dd className="font-semibold">{r.contact}</dd>
              </dl>
              {r.kind === "counsellor" && <div className="mt-auto">{student ? <button className="btn btn-line" onClick={() => setAsk(r)}>Request a slot</button> : <Link href="/login?role=student" className="btn-text">Sign in to request a slot</Link>}</div>}
            </article>
          );
        })}
      </div>

      <Poster />
      <SlotDialog r={ask} onClose={() => setAsk(null)} onSent={() => { setAsk(null); setTick((t) => t + 1); toast("Request sent to the counselling desk"); }} />
    </div>
  );
}

function SlotDialog({ r, onClose, onSent }: { r: Resource | null; onClose: () => void; onSent: () => void }) {
  const [when, setWhen] = useState("Afternoon");
  const [err, setErr] = useState("");
  return (
    <Dialog open={!!r} onClose={() => { setErr(""); onClose(); }} title={`Request a slot with ${r?.name ?? ""}`}>
      <p className="text-slate-700">They see your student ID and the time you prefer. You do not have to give a reason.</p>
      <div className="mt-4 flex flex-wrap gap-2">{["Morning", "Afternoon", "Evening"].map((t) => <button key={t} className="chip" aria-pressed={when === t} onClick={() => setWhen(t)}>{t}</button>)}</div>
      {err && <p role="alert" className="mt-3 text-terra-800">{err}</p>}
      <button className="btn btn-primary mt-5" onClick={async () => {
        try { await roleApi("/api/slots", "POST", { resourceId: r?.id, preferred: when }); setErr(""); onSent(); }
        catch (e) { setErr(e instanceof ApiError && e.status === 403 ? "Your sign-in ended. Sign in again to send this." : errText(e)); }
      }}>Send request</button>
    </Dialog>
  );
}

const PLACES = ROOMS.filter((r) => r.place);
function Poster() {
  const [slug, setSlug] = useState("library");
  const [qr, setQr] = useState("");
  const room = PLACES.find((r) => r.slug === slug)!;
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(`${window.location.origin}/q/${slug}`, { width: 600, margin: 1, color: { dark: "#232d36", light: "#ffffff" } }).then((d) => live && setQr(d));
    return () => { live = false; };
  }, [slug]);
  return (
    <section className="mt-20 grid items-center gap-10 md:grid-cols-2" aria-labelledby="poster">
      <div>
        <h2 id="poster" className="text-3xl font-bold">Put up a poster</h2>
        <p className="mt-3 max-w-prose text-slate-700">The code opens a room in the phone&apos;s browser with no app and no sign-up. The helpline is printed below it, for anyone who doesn&apos;t scan.</p>
        <div role="group" aria-label="Poster location" className="mt-5 flex flex-wrap gap-2">{PLACES.map((r) => <button key={r.slug} className="chip" aria-pressed={slug === r.slug} onClick={() => setSlug(r.slug)}>{r.place!.label}</button>)}</div>
        <div className="mt-5 flex flex-wrap items-center gap-5"><button className="btn btn-primary" onClick={() => window.print()}><Printer size={18} aria-hidden /> Print poster</button><Link href={`/q/${slug}`} className="btn-text">See what the code opens</Link></div>
      </div>
      <div className="print-poster mx-auto w-full max-w-sm border border-line bg-white p-8 text-center shadow-[0_14px_40px_rgb(35_45_54/0.12)]">
        <p className="text-2xl leading-tight font-bold">{room.place!.line}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr ? <img src={qr} alt={`QR code that opens the ${room.name} room`} className="mx-auto my-5 aspect-square w-52" /> : <div className="mx-auto my-5 aspect-square w-52 bg-slate-100" />}
        <p className="font-semibold">Scan to sit with other students. No name needed.</p>
        <p className="mt-5 border-t border-line pt-4 text-slate-700">Rather talk to someone trained?<br /><strong className="text-2xl text-slate-900">Tele-MANAS {HELPLINE.number}</strong><br />Free, 24/7</p>
      </div>
    </section>
  );
}
