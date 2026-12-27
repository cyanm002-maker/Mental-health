"use client";
import { ChevronDown, MapPin } from "lucide-react";
import { useState } from "react";
import { useShell } from "@/components/shell";
import { PrivacyBadge, Switch } from "@/components/ui";
import { useCooldown, usePrefs } from "@/lib/client";
import { ROOMS, roomBySlug, TAGS, type TagId } from "@/lib/content";
import { Buddy } from "./buddy";
import { FeedMuted, RoomThread } from "./thread";

export function RoomsView({ initial }: { initial: string }) {
  const [slug, setSlug] = useState(initial);
  const [tag, setTag] = useState<TagId | null>(null);
  const [buddy, setBuddy] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const cooldown = useCooldown(); // one per person, shared by every room
  const [prefs] = usePrefs();
  const { openControls } = useShell();
  const room = roomBySlug(slug)!;
  const rooms = ROOMS.filter((r) => !tag || r.tags.includes(tag));

  function open(next: string) {
    setSlug(next);
    setBuddy(false);
    setListOpen(false);
    window.history.replaceState(null, "", `/rooms?room=${next}`);
  }

  return (
    <div className="mx-auto grid max-w-7xl gap-4 px-3 pt-3 sm:px-6 sm:pt-5 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-6">
      <aside className="lg:py-1">
        <button className="btn btn-line w-full justify-between lg:hidden" aria-expanded={listOpen} onClick={() => setListOpen(!listOpen)}>
          Change room or find a buddy <ChevronDown size={18} aria-hidden className={listOpen ? "rotate-180" : ""} />
        </button>
        <div className={`${listOpen ? "" : "hidden"} pt-3 lg:block lg:pt-0`}>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter rooms by topic">
            {TAGS.map((t) => (
              <button key={t.id} className="chip" aria-pressed={tag === t.id} onClick={() => setTag(tag === t.id ? null : t.id)}>{t.label}</button>
            ))}
          </div>
          <ul className="mt-4 space-y-0.5">
            {rooms.map((r) => (
              <li key={r.slug}>
                <button onClick={() => open(r.slug)} aria-current={!buddy && r.slug === slug} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-ctl px-3 text-left font-medium hover:bg-sage-100 aria-[current=true]:bg-sage-200 aria-[current=true]:text-sage-800">
                  {r.name}{r.place && <MapPin size={15} aria-label="Has a campus poster" className="shrink-0 text-slate-600" />}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-5 rounded-panel bg-slate-100 p-4">
            <Switch checked={buddy} onChange={(v) => { setBuddy(v); setListOpen(false); }} label="Mood Buddy" hint="One person, 15 minutes, then the chat is deleted." />
          </div>
        </div>
      </aside>

      <section className="panel flex h-[calc(100dvh-14rem)] min-h-[27rem] flex-col overflow-hidden lg:h-[calc(100dvh-10.5rem)]">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-3 sm:px-6">
          <div>
            <h1 className="text-xl font-bold sm:text-2xl">{buddy ? "Mood Buddy" : room.name}</h1>
            <p className="text-[0.95rem] text-slate-600 max-sm:hidden">{buddy ? "A short chat with one other student." : room.about}</p>
          </div>
          <PrivacyBadge kind="shared" />
        </div>
        {buddy ? <Buddy cooldown={cooldown} /> : prefs.hideFeeds ? <FeedMuted onOpen={openControls} /> : <RoomThread key={slug} room={room} cooldown={cooldown} />}
      </section>
    </div>
  );
}
