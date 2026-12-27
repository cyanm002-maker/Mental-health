import type { Metadata } from "next";
import { roomBySlug } from "@/lib/content";
import { RoomsView } from "./view";

export const metadata: Metadata = { title: "Rooms" };

export default async function Page({ searchParams }: { searchParams: Promise<{ room?: string | string[] }> }) {
  const { room } = await searchParams;
  const slug = typeof room === "string" && roomBySlug(room) ? room : "exams";
  return <RoomsView key={slug} initial={slug} />;
}
