"use client";
import { ArrowRight, Mic, Phone, Square, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useShell } from "@/components/shell";
import { Notice, PrivacyBadge } from "@/components/ui";
import { clearAllAudio, deleteAudio, loadAudio, saveAudio } from "@/lib/audioStore";
import { useLocal, useMounted } from "@/lib/client";
import { hasDistressCue } from "@/lib/safety";

type KeywordId = "exam" | "sleep" | "overwhelmed" | "interview" | "family" | "lonely";

type ResourceReply = {
  title: string;
  body: string;
  exercise: string;
  linkHref: string;
  linkLabel: string;
};

type VoiceNote = {
  id: string;
  createdAt: number;
  durationSec: number;
  transcript: string;
  tags: KeywordId[];
  reply: ResourceReply;
  hasAudio: boolean;
  distressCue: boolean;
};

type SpeechRecResult = { isFinal: boolean; 0: { transcript: string } };
type SpeechRecEvent = { resultIndex: number; results: ArrayLike<SpeechRecResult> };
type SpeechRecInstance = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechRecCtor = new () => SpeechRecInstance;

const NO_NOTES: VoiceNote[] = [];
const MAX_RECORD_SECONDS = 120;

const KEYWORDS: { id: KeywordId; label: string; patterns: RegExp[]; reply: ResourceReply }[] = [
  {
    id: "exam",
    label: "exam",
    patterns: [/\bexam(s)?\b/i, /\bbacklog(s)?\b/i, /\bviva\b/i, /\brevision\b/i, /\bpaper(s)?\b/i, /\bresult(s)?\b/i],
    reply: {
      title: "One page at a time",
      body: "Papers and backlogs feel heavier when you stare at the whole syllabus. Narrow it down to just the next 20 minutes.",
      exercise: "Try 4-4-6 breathing: inhale 4s, hold 4s, exhale slowly for 6s (3 rounds).",
      linkHref: "/rooms?room=exams",
      linkLabel: "Open Exams & backlogs room",
    },
  },
  {
    id: "sleep",
    label: "sleep",
    patterns: [/\bsleep(ing)?\b/i, /\bawake\b/i, /\binsomnia\b/i, /\blate\b/i, /\btired\b/i, /\brest\b/i],
    reply: {
      title: "Give tonight a soft landing",
      body: "You don't have to figure out tomorrow while exhausted. Even 15 screen-free minutes can quiet things down.",
      exercise: "Unclench your jaw, drop your shoulders, and notice 3 quiet sounds around you.",
      linkHref: "/rooms?room=hostel",
      linkLabel: "Sit in the Hostel corridor room",
    },
  },
  {
    id: "overwhelmed",
    label: "overwhelmed",
    patterns: [/\boverwhelm(ed|ing)?\b/i, /\bpanic\b/i, /\bstress(ed)?\b/i, /\btoo much\b/i, /\bburnt?\s?out\b/i],
    reply: {
      title: "Shrink the moment down",
      body: "When everything hits at once, choose one thing you're allowed to pause until tomorrow.",
      exercise: "5-4-3-2-1 reset: spot 5 things you see, 4 you can touch, and 3 you hear.",
      linkHref: "/resources",
      linkLabel: "See people you can talk to",
    },
  },
  {
    id: "interview",
    label: "interview",
    patterns: [/\binterview(s)?\b/i, /\bplacement(s)?\b/i, /\breject(ed|ion)?\b/i, /\bshortlist\b/i, /\boffer\b/i],
    reply: {
      title: "One outcome doesn't measure you",
      body: "Placement season and silence from recruiters are draining. Other students have written about navigating the same stretch.",
      exercise: "Jot down one thing you practiced today—even if there's no result yet.",
      linkHref: "/stories",
      linkLabel: "Read student failure stories",
    },
  },
  {
    id: "family",
    label: "family",
    patterns: [/\bfamily\b/i, /\bparents?\b/i, /\bhome\b/i, /\bexpectation(s)?\b/i, /\bcall(s)?\s+home\b/i],
    reply: {
      title: "Expectations can feel heavy",
      body: "Balancing what home hopes for and what you need is tough. It's okay to take a breather before calling back.",
      exercise: "Tell yourself quietly: \"I can listen without having every answer today.\"",
      linkHref: "/rooms?room=family-pressure",
      linkLabel: "Open Family pressure room",
    },
  },
  {
    id: "lonely",
    label: "lonely",
    patterns: [/\blonely\b/i, /\balone\b/i, /\bisolat(ed|ion)\b/i, /\bhomesick\b/i, /\bno one\b/i],
    reply: {
      title: "You don't have to sit alone",
      body: "Quiet evenings hit harder on a busy campus. Stepping into a room just to read along still counts as company.",
      exercise: "Move near a window, drink a glass of water, or read one post from someone in the same boat.",
      linkHref: "/rooms?room=canteen",
      linkLabel: "Sit at the Canteen table",
    },
  },
];

const DEFAULT_REPLY: ResourceReply = {
  title: "Glad you got that off your chest",
  body: "Saying it out loud—even just to yourself—can lighten the mental loop. Listen back later or delete it whenever you're done.",
  exercise: "Take one slow exhale before stepping back into your day.",
  linkHref: "/stories",
  linkLabel: "Read a student story",
};

function getSpeechCtor(): SpeechRecCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecCtor;
    webkitSpeechRecognition?: SpeechRecCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function matchKeywords(text: string, picked: KeywordId[]): { tags: KeywordId[]; reply: ResourceReply } {
  const matched = new Set<KeywordId>(picked);
  for (const kw of KEYWORDS) {
    if (kw.patterns.some((re) => re.test(text))) {
      matched.add(kw.id);
    }
  }
  const tags = Array.from(matched);
  const firstMatch = tags.length ? KEYWORDS.find((k) => k.id === tags[0]) : undefined;
  return { tags, reply: firstMatch?.reply ?? DEFAULT_REPLY };
}

function formatTimer(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatTimestamp(ms: number) {
  return new Date(ms).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function pickMimeType() {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return "";
  }
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  return candidates.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
}

export function VoiceBox() {
  const mounted = useMounted();
  const { openCrisis } = useShell();
  const [notes, setNotes] = useLocal<VoiceNote[]>("cc.voiceNotes", NO_NOTES);

  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [draftText, setDraftText] = useState("");
  const [interimText, setInterimText] = useState("");
  const [selectedTags, setSelectedTags] = useState<KeywordId[]>([]);
  const [pendingBlob, setPendingBlob] = useState<Blob | null>(null);
  const [pendingUrl, setPendingUrl] = useState<string | null>(null);
  const [pendingDuration, setPendingDuration] = useState(0);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [latestReply, setLatestReply] = useState<{ reply: ResourceReply; tags: KeywordId[] } | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const speechRef = useRef<SpeechRecInstance | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);

  const canRecord = useMemo(
    () =>
      mounted &&
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== "undefined",
    [mounted],
  );
  const canTranscribe = useMemo(() => mounted && Boolean(getSpeechCtor()), [mounted]);

  const combinedDraft = `${draftText} ${interimText}`.trim();
  const previewMatch = useMemo(
    () => matchKeywords(combinedDraft, selectedTags),
    [combinedDraft, selectedTags],
  );
  const draftHasDistress = mounted && hasDistressCue(combinedDraft);
  const hasAnyContent = Boolean(pendingBlob || combinedDraft || selectedTags.length > 0);

  // Revoke preview object URL on change/unmount.
  useEffect(() => {
    return () => {
      if (pendingUrl) URL.revokeObjectURL(pendingUrl);
    };
  }, [pendingUrl]);

  // Clean up mic streams, recorder, speech recognition, and timers on unmount.
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (speechRef.current) {
        try {
          speechRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  function stopTracksAndTimers() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (speechRef.current) {
      try {
        speechRef.current.stop();
      } catch {
        // ignore
      }
      speechRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setInterimText("");
  }

  async function startRecording() {
    setErrorMsg("");
    setStatusMsg("");
    setLatestReply(null);

    if (!canRecord) {
      setErrorMsg(
        "Voice recording isn't supported in this browser. You can still type a quick note or tap keywords below.",
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = pickMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      startTimeRef.current = Date.now();
      setSeconds(0);

      if (pendingUrl) {
        URL.revokeObjectURL(pendingUrl);
        setPendingUrl(null);
      }
      setPendingBlob(null);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const finalDuration = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
        const blobType = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: blobType });
        chunksRef.current = [];
        stopTracksAndTimers();
        setRecording(false);
        setSeconds(finalDuration);

        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          setPendingBlob(blob);
          setPendingUrl(url);
          setPendingDuration(finalDuration);
          setStatusMsg("Recording ready on this device. Add a note or keywords if you like, then save.");
        } else {
          setErrorMsg("Nothing was captured. Try recording for a second or two longer.");
        }
      };

      recorder.start();
      setRecording(true);

      timerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
        setSeconds(elapsed);
        if (elapsed >= MAX_RECORD_SECONDS && recorder.state !== "inactive") {
          recorder.stop();
        }
      }, 500);

      // Optional live browser speech-to-text
      const SpeechCtor = getSpeechCtor();
      if (SpeechCtor) {
        try {
          const rec = new SpeechCtor();
          rec.continuous = true;
          rec.interimResults = true;
          rec.lang = "en-IN";
          rec.onresult = (ev) => {
            let finalChunk = "";
            let interimChunk = "";
            for (let i = ev.resultIndex; i < ev.results.length; i++) {
              const res = ev.results[i];
              const txt = res[0]?.transcript ?? "";
              if (res.isFinal) finalChunk += `${txt} `;
              else interimChunk += txt;
            }
            if (finalChunk.trim()) {
              setDraftText((prev) => `${prev}${prev ? " " : ""}${finalChunk.trim()}`);
            }
            setInterimText(interimChunk.trim());
          };
          rec.onerror = () => {
            // Silently fall back to audio-only without interrupting recording.
            setInterimText("");
          };
          rec.onend = () => {
            setInterimText("");
          };
          rec.start();
          speechRef.current = rec;
        } catch {
          // SpeechRecognition may be blocked even when mic recording works.
        }
      }
    } catch (e) {
      stopTracksAndTimers();
      setRecording(false);
      const name = e instanceof DOMException ? e.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setErrorMsg(
          "Microphone permission was turned off. You can allow it in your browser settings, or just use the note box and chips below.",
        );
      } else if (name === "NotFoundError") {
        setErrorMsg("No microphone was found on this device. You can still leave a private text note below.");
      } else {
        setErrorMsg("Could not start recording right now. You can still type a note or pick keywords below.");
      }
    }
  }

  function stopRecording() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    } else {
      stopTracksAndTimers();
      setRecording(false);
    }
  }

  function toggleTag(id: KeywordId) {
    setSelectedTags((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  }

  function discardPending() {
    if (pendingUrl) URL.revokeObjectURL(pendingUrl);
    setPendingUrl(null);
    setPendingBlob(null);
    setPendingDuration(0);
    setSeconds(0);
    setDraftText("");
    setInterimText("");
    setSelectedTags([]);
    setStatusMsg("");
    setErrorMsg("");
  }

  async function saveNote() {
    if (!hasAnyContent || saving) return;
    setSaving(true);
    setErrorMsg("");

    const id =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `vn-${Date.now()}`;
    const transcript = combinedDraft.trim();
    const { tags, reply } = matchKeywords(transcript, selectedTags);
    const distressCue = hasDistressCue(transcript);
    let hasAudio = false;

    if (pendingBlob) {
      try {
        await saveAudio(id, pendingBlob);
        hasAudio = true;
      } catch {
        setErrorMsg(
          "Your browser blocked local audio storage, so only the note text and matched reply were saved.",
        );
      }
    }

    const entry: VoiceNote = {
      id,
      createdAt: Date.now(),
      durationSec: pendingBlob ? Math.max(1, pendingDuration) : 0,
      transcript,
      tags,
      reply,
      hasAudio,
      distressCue,
    };

    setNotes((prev) => [entry, ...prev]);
    setLatestReply({ reply, tags });
    if (pendingUrl) URL.revokeObjectURL(pendingUrl);
    setPendingUrl(null);
    setPendingBlob(null);
    setPendingDuration(0);
    setSeconds(0);
    setDraftText("");
    setInterimText("");
    setSelectedTags([]);
    setStatusMsg(hasAudio ? "Voice note saved privately on this device." : "Note saved privately on this device.");
    setSaving(false);
  }

  async function removeNote(note: VoiceNote) {
    setNotes((prev) => prev.filter((n) => n.id !== note.id));
    if (note.hasAudio) {
      await deleteAudio(note.id).catch(() => {});
    }
  }

  async function clearAllNotes() {
    setNotes([]);
    setLatestReply(null);
    setStatusMsg("All private voice notes cleared from this device.");
    await clearAllAudio().catch(() => {});
  }

  return (
    <section className="mt-16" aria-labelledby="voice-box-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="voice-box-heading" className="text-3xl font-bold">
              Voice-note drop box
            </h2>
            <PrivacyBadge kind="local" />
          </div>
          <p className="mt-2 text-slate-700">
            Let out a thought in your own voice. Audio stays on this device—never uploaded to our server.
          </p>
        </div>

        {mounted && notes.length > 0 && (
          <button type="button" className="btn-text text-slate-600" onClick={clearAllNotes}>
            Clear all voice notes
          </button>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Recorder & quick note composer */}
        <div className="panel space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-3">
            {!recording ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={!mounted}
                onClick={startRecording}
              >
                <Mic size={18} aria-hidden /> Record voice note
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-crisis"
                onClick={stopRecording}
              >
                <Square size={16} aria-hidden /> Stop recording
              </button>
            )}

            <span
              aria-live="polite"
              className={`rounded-full px-3 py-1 text-sm font-semibold tabular-nums ${
                recording
                  ? "bg-terra-100 text-terra-800"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {recording ? `Recording · ${formatTimer(seconds)}` : pendingBlob ? `Captured · ${formatTimer(pendingDuration)}` : "00:00"}
            </span>
          </div>

          <p className="text-xs text-slate-600">
            {!mounted
              ? "Checking browser audio support…"
              : !canRecord
                ? "Voice recording isn't available in this browser, so you can type a quick note or tap chips instead."
                : canTranscribe
                  ? "Audio is stored in your browser's local storage (IndexedDB). Live speech-to-text stays on your device."
                  : "Audio is stored in your browser's local storage (IndexedDB). Live transcription isn't supported in this browser—type or tap keywords if you'd like."}
          </p>

          {pendingUrl && (
            <div className="rounded-ctl bg-slate-100 p-3">
              <p className="mb-2 text-xs font-semibold text-slate-700">Preview before saving</p>
              <audio controls src={pendingUrl} className="w-full" />
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-900">
              Optional note or transcript
              <textarea
                className="field voice mt-1.5 font-normal"
                rows={3}
                maxLength={800}
                value={interimText ? `${draftText}${draftText ? " " : ""}${interimText}` : draftText}
                onChange={(e) => {
                  setInterimText("");
                  setDraftText(e.target.value);
                }}
                placeholder="Write a line, or let live captions fill this in while you speak…"
              />
            </label>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-slate-900">
              Quick topic chips
            </legend>
            <div className="flex flex-wrap gap-2">
              {KEYWORDS.map((kw) => (
                <button
                  key={kw.id}
                  type="button"
                  className="chip"
                  aria-pressed={selectedTags.includes(kw.id)}
                  onClick={() => toggleTag(kw.id)}
                >
                  {kw.label}
                </button>
              ))}
            </div>
          </fieldset>

          {draftHasDistress && (
            <Notice tone="terra">
              <p className="font-semibold">That sounds really heavy to carry alone.</p>
              <p className="mt-1 text-sm">
                Your note isn&apos;t blocked and stays private on this device. If you want a real person right now, Tele-MANAS is free and answers 24/7.
              </p>
              <button
                type="button"
                className="btn btn-crisis mt-3"
                onClick={() => openCrisis()}
              >
                <Phone size={16} aria-hidden /> Talk to someone now
              </button>
            </Notice>
          )}

          {errorMsg && <Notice tone="terra">{errorMsg}</Notice>}
          {statusMsg && !errorMsg && <Notice>{statusMsg}</Notice>}

          {(hasAnyContent || latestReply) && (
            <div className="rounded-ctl bg-sage-100 p-4 text-sage-800">
              <p className="text-xs font-semibold uppercase tracking-wide">
                {latestReply && !hasAnyContent ? "Matched reply" : "Instant reply preview"}
              </p>
              <h3 className="mt-1 text-base font-bold text-slate-900">
                {(latestReply && !hasAnyContent ? latestReply.reply : previewMatch.reply).title}
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                {(latestReply && !hasAnyContent ? latestReply.reply : previewMatch.reply).body}
              </p>
              <p className="mt-2 text-sm font-medium text-sage-800">
                Try: {(latestReply && !hasAnyContent ? latestReply.reply : previewMatch.reply).exercise}
              </p>
              <Link
                href={(latestReply && !hasAnyContent ? latestReply.reply : previewMatch.reply).linkHref}
                className="btn-text mt-2 text-sage-800"
              >
                {(latestReply && !hasAnyContent ? latestReply.reply : previewMatch.reply).linkLabel}{" "}
                <ArrowRight size={15} aria-hidden />
              </Link>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="btn btn-primary"
              disabled={!hasAnyContent || recording || saving}
              onClick={saveNote}
            >
              {saving ? "Saving…" : pendingBlob ? "Save voice note" : "Save note"}
            </button>
            {hasAnyContent && !recording && (
              <button type="button" className="btn-text text-slate-600" onClick={discardPending}>
                Discard
              </button>
            )}
          </div>
        </div>

        {/* Saved private notes list */}
        <div>
          <h3 className="text-xl font-bold">Your saved notes</h3>
          {!mounted ? (
            <p className="mt-2 text-sm text-slate-600">Loading local notes…</p>
          ) : notes.length === 0 ? (
            <p className="mt-2 text-slate-700">
              No voice notes yet. Anything you drop here stays in your browser—we hold no copy.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {notes.map((note) => (
                <SavedNoteCard
                  key={note.id}
                  note={note}
                  onDelete={() => removeNote(note)}
                  onOpenCrisis={() => openCrisis()}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

function SavedNoteCard({
  note,
  onDelete,
  onOpenCrisis,
}: {
  note: VoiceNote;
  onDelete: () => void;
  onOpenCrisis: () => void;
}) {
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioError, setAudioError] = useState(false);

  useEffect(() => {
    if (!note.hasAudio) return;
    let active = true;
    let createdUrl: string | null = null;

    loadAudio(note.id)
      .then((blob) => {
        if (!active) return;
        if (!blob) {
          setAudioError(true);
          return;
        }
        createdUrl = URL.createObjectURL(blob);
        setAudioUrl(createdUrl);
      })
      .catch(() => {
        if (active) setAudioError(true);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [note.id, note.hasAudio]);

  return (
    <li className="panel arrive p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">
            {formatTimestamp(note.createdAt)}
            {note.durationSec > 0 && (
              <span className="ml-2 font-normal text-slate-600 tabular-nums">
                · {formatTimer(note.durationSec)}
              </span>
            )}
          </p>
          {note.tags.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {note.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-sage-100 px-2 py-0.5 text-xs font-semibold text-sage-800"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete voice note from ${formatTimestamp(note.createdAt)}`}
          className="grid size-9 shrink-0 place-items-center rounded-ctl text-slate-600 hover:bg-terra-100 hover:text-terra-800"
        >
          <Trash2 size={16} aria-hidden />
        </button>
      </div>

      {note.hasAudio && (
        <div className="mt-3">
          {audioUrl ? (
            <audio controls src={audioUrl} className="w-full" />
          ) : audioError ? (
            <p className="text-xs text-slate-600">Audio clip is unavailable in this browser session.</p>
          ) : (
            <p className="text-xs text-slate-600">Loading audio clip…</p>
          )}
        </div>
      )}

      {note.transcript && (
        <p className="voice mt-3 whitespace-pre-wrap text-[0.98rem] text-slate-900">
          {note.transcript}
        </p>
      )}

      {note.distressCue && (
        <div className="mt-3 rounded-ctl bg-terra-100 p-3 text-sm text-terra-800">
          <p className="font-semibold">You don&apos;t have to carry this alone.</p>
          <button type="button" className="btn-text mt-1 text-terra-800" onClick={onOpenCrisis}>
            <Phone size={14} aria-hidden /> Open helpline options (14416)
          </button>
        </div>
      )}

      <div className="mt-3 rounded-ctl bg-slate-100 p-3 text-sm">
        <p className="font-semibold text-slate-900">{note.reply.title}</p>
        <p className="mt-0.5 text-slate-700">{note.reply.exercise}</p>
        <Link href={note.reply.linkHref} className="btn-text mt-1 text-sage-800">
          {note.reply.linkLabel} <ArrowRight size={14} aria-hidden />
        </Link>
      </div>
    </li>
  );
}
