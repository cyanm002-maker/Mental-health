import type { Metadata } from "next";
import Link from "next/link";
import { roomBySlug, ROOMS } from "@/lib/content";
import { QrEntry } from "./entry";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return { title: roomBySlug((await params).slug)?.name ?? "Find a room" };
}

export default async function Page({ params }: P) {
  const room = roomBySlug((await params).slug);
  if (room) return <QrEntry room={room} />;
  return (
    <div className="mx-auto max-w-md px-4 pt-12">
      <h1 className="text-3xl font-bold">This poster points to a room that has closed.</h1>
      <p className="mt-3 text-slate-700">These places are open:</p>
      <div className="mt-5 grid gap-3">
        {ROOMS.filter((r) => r.place).map((r) => <Link key={r.slug} href={`/q/${r.slug}`} className="btn btn-line">{r.place!.label}</Link>)}
      </div>
    </div>
  );
}
