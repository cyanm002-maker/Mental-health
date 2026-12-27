import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { PrivacyBadge } from "@/components/ui";

const SPLIT = [
  ["Your plan, hard stop and weekly recap", "Messages in rooms, under a made-up name"],
  ["Notes to your future self", "Stories, after a moderator approves them"],
  ["Drafts you have not sent", "Reports, without who sent them"],
  ["Stories you saved for later", "A random session code, gone in 12 hours"],
];

export default function Home() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <section className="grid items-center gap-x-12 gap-y-8 pt-10 pb-16 lg:grid-cols-[1.1fr_0.9fr] lg:pt-12">
        <div>
          <h1 className="text-[clamp(2.4rem,5.4vw,4.4rem)] leading-[1.04] font-bold text-sage-800">
            A place to say the semester is not going to plan.
          </h1>
          <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-slate-700">
            Talk with other students without giving your name. Read how people got through a setback. Find a campus counsellor when you want one.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/rooms" className="btn btn-primary min-h-13 px-6 text-lg">Enter anonymously <ArrowRight size={20} aria-hidden /></Link>
            <Link href="/login" className="btn-text text-base">Login</Link>
          </div>
          <p className="mt-8 max-w-[34rem] border-l-4 border-terra-600 pl-4 text-slate-700">
            CampusCare is peer support and signposting. It is not therapy, diagnosis or an emergency service.
          </p>
        </div>
        <Image src="/images/courtyard.jpg" alt="Painting of a neem tree with a stone bench around it in a college courtyard at dusk" width={1176} height={1568} priority sizes="(max-width: 1024px) 100vw, 45vw" className="painting mx-auto max-h-[42rem] w-full object-contain max-lg:max-h-[26rem]" />
      </section>

      <section aria-labelledby="inside" className="pb-20">
        <h2 id="inside" className="mb-6 text-3xl font-bold">What you can do here</h2>
        <div className="grid gap-4 lg:grid-cols-12">
          <Link href="/rooms" className="panel group p-6 hover:border-sage-600 sm:p-8 lg:col-span-7 lg:row-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-2xl font-bold">Sit in a topic room</h3><PrivacyBadge kind="shared" /></div>
            <p className="mt-2 max-w-prose text-slate-700">Exams, placements, family, hostel. Read along or write one line. For something quieter, ask for a Mood Buddy: one person, fifteen minutes.</p>
            <div className="mt-8 space-y-6 border-t border-line pt-6">
              {[
                ["Slow Heron 41", "I think the failing part is what I'm actually scared of, not the paper."],
                ["Mild Ferry 18", "Closing the laptop at 11 tonight whatever happens. Saying it here so I do it."],
                ["Patient Jamun 22", "Same. 11 it is."],
              ].map(([who, text]) => (
                <div key={who}><p className="text-sm font-semibold text-sage-600">{who}</p><p className="voice text-lg">{text}</p></div>
              ))}
            </div>
          </Link>
          <Link href="/stories" className="rounded-panel bg-sage-800 p-6 text-white hover:bg-[#1e3126] sm:p-8 lg:col-span-5">
            <h3 className="text-2xl font-bold">Read a failure story</h3>
            <p className="voice mt-4 text-xl leading-snug">&ldquo;I deleted the sheet and kept a list of questions I had learned to answer instead.&rdquo;</p>
            <p className="mt-4 text-sage-200">Setbacks from students, each with what helped afterwards.</p>
          </Link>
          <Link href="/balance" className="panel p-6 hover:border-sage-600 sm:p-8 lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-2xl font-bold">Give the day an end</h3><PrivacyBadge kind="local" /></div>
            <p className="mt-2 text-slate-700">Plan around your energy, then draw a line where work stops.</p>
            <div aria-hidden className="mt-5 text-sm font-medium">
              <div className="flex gap-2"><span className="w-1/2 rounded-ctl bg-slate-200 px-3 py-2">Signals revision</span><span className="w-1/3 rounded-ctl bg-terra-100 px-3 py-2">Dinner, friends</span></div>
              <div className="mt-3 flex items-center gap-3 font-bold text-terra-600"><span className="h-0.5 flex-1 bg-terra-600" />Hard stop, 9:30 pm</div>
            </div>
          </Link>
          <Link href="/q/library" className="panel grid items-center gap-4 p-6 hover:border-sage-600 lg:col-span-5">
            <Image src="/images/library.jpg" alt="" width={1568} height={882} sizes="(max-width: 1024px) 90vw, 35vw" className="painting w-full" />
            <div><h3 className="text-xl font-bold">Scan in from the library or canteen</h3><p className="mt-1 text-slate-700">Posters around campus open a room straight away. Nothing to install.</p></div>
          </Link>
          <Link href="/resources" className="flex flex-col justify-between gap-8 rounded-panel bg-slate-200 p-6 hover:bg-[#bccad2] sm:p-8 lg:col-span-7">
            <div><h3 className="text-2xl font-bold">Find a person whose job is to help</h3><p className="mt-2 max-w-prose text-slate-700">Counsellors, peer hours and the academic advising desk, with opening times and the languages they speak.</p></div>
            <p className="text-5xl font-bold tracking-tight sm:text-6xl">14416<span className="mt-1 block text-base font-medium tracking-normal">Tele-MANAS, free, day and night, across India</span></p>
          </Link>
        </div>
      </section>

      <section aria-labelledby="privacy" className="grid gap-8 lg:grid-cols-[1fr_2fr]">
        <div>
          <h2 id="privacy" className="text-3xl font-bold">Where your words go</h2>
          <p className="mt-3 text-slate-700">Two badges appear across CampusCare. They always mean the same thing. Logging in never connects to rooms or stories.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {([["local", 0, "Stays in this browser. We cannot read it."], ["shared", 1, "Saved on our server. Moderators can review it."]] as const).map(([kind, i, line]) => (
            <div key={kind} className={`rounded-panel p-6 ${kind === "local" ? "bg-sage-100" : "bg-slate-100"}`}>
              <PrivacyBadge kind={kind} />
              <p className="mt-3 font-semibold">{line}</p>
              <ul className="mt-3 space-y-2 text-slate-700">{SPLIT.map((r) => <li key={r[i]}>{r[i]}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
