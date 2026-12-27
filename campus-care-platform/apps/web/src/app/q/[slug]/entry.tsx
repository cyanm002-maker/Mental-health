"use client";
import { ArrowRight, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PrivacyBadge } from "@/components/ui";
import { errText, joinAnon } from "@/lib/client";
import type { Room } from "@/lib/content";

export function QrEntry({ room }: { room: Room }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function join() {
    setBusy(true);
    setErr("");
    try {
      await joinAnon();
      router.push(`/rooms?room=${room.slug}`);
    } catch (e) {
      setErr(errText(e));
      setBusy(false);
    }
  }
  return (
    <div className="mx-auto grid max-w-md items-center gap-x-12 px-4 pt-3 md:max-w-5xl md:grid-cols-2 md:pt-12">
      <Image src={room.place?.image ?? "/images/hostel.jpg"} alt={room.place?.alt ?? ""} width={1568} height={882} priority sizes="(max-width: 768px) 100vw, 50vw" className="painting w-full" />
      <div className="pt-3">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-sage-200 px-3 py-1.5 text-sm font-semibold text-sage-800"><MapPin size={15} aria-hidden /> {room.place?.label ?? room.name}</p>
        <h1 className="mt-3 text-3xl leading-tight font-bold sm:text-4xl">{room.place?.line ?? room.about}</h1>
        <p className="mt-2 text-lg text-slate-700">{room.name} is open. You get a made-up name, and nobody sees who you are.</p>
        <button onClick={join} disabled={busy} className="btn btn-primary mt-5 min-h-14 w-full text-lg">{busy ? "Opening the room" : <>Join without a name <ArrowRight size={20} aria-hidden /></>}</button>
        {err && <p role="alert" className="mt-3 text-terra-800">{err}</p>}
        <div className="mt-3 flex items-center gap-3 text-sm text-slate-600"><PrivacyBadge kind="shared" /> <span>What you post is moderated.</span></div>
        <section className="mt-7 border-t border-line pt-5">
          <h2 className="text-lg font-bold">Not ready to chat?</h2>
          <div className="mt-2 grid gap-2 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3">
            <Link href="/stories" className="btn btn-line">Read a story</Link>
            <Link href="/balance" className="btn btn-line">Plan the day</Link>
            <Link href="/resources" className="btn btn-line">Find a person</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
