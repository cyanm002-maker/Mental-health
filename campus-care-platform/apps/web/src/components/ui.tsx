"use client";
import { Eye, EyeOff, Lock, Users, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

export function PrivacyBadge({ kind, className = "" }: { kind: "local" | "shared"; className?: string }) {
  const local = kind === "local";
  const Icon = local ? Lock : Users;
  return (
    <span
      title={local ? "Stays in this browser. Never sent to us." : "Stored on our server. Moderators can review it."}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.8rem] font-semibold whitespace-nowrap ${
        local ? "bg-sage-200 text-sage-800" : "bg-slate-200 text-slate-900"
      } ${className}`}
    >
      <Icon size={13} aria-hidden /> {local ? "Local-only" : "Moderated / Shared"}
    </span>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  children,
  drawer = false,
  tone = "paper",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  drawer?: boolean;
  tone?: "paper" | "crisis";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const crisis = tone === "crisis";
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && !crisis && onClose()}
      className={`overflow-y-auto overscroll-contain p-0 ${drawer ? "dlg-drawer" : "dlg-center rounded-panel"} ${
        crisis ? "bg-slate-900 text-white" : "bg-paper"
      }`}
    >
      {open && (
        <div className="p-5 sm:p-7">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 className={`font-bold ${crisis ? "text-2xl sm:text-3xl" : "text-2xl"}`}>{title}</h2>
            <button
              onClick={onClose}
              aria-label="Close"
              className={`-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-ctl ${crisis ? "hover:bg-white/15" : "hover:bg-sage-100"}`}
            >
              <X size={20} aria-hidden />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex min-h-11 w-full items-center justify-between gap-4 text-left">
      <span>
        <span className="block font-semibold">{label}</span>
        {hint && <span className="block text-sm text-slate-600">{hint}</span>}
      </span>
      <span aria-hidden className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? "bg-sage-600" : "bg-[#7d8790]"}`}>
        <span className={`absolute top-1 left-1 size-5 rounded-full bg-white transition-transform ${checked ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}

/** Covers sensitive text until the reader chooses to see it. */
export function Veil({ notes, children }: { notes: string[]; children: ReactNode }) {
  const [shown, setShown] = useState(false);
  if (!notes.length) return <>{children}</>;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 rounded-ctl bg-terra-100 px-3 py-1 text-sm text-terra-800">
        <span>Mentions {notes.join(", ").toLowerCase()}</span>
        <button className="btn-text" aria-expanded={shown} onClick={() => setShown(!shown)}>
          {shown ? <EyeOff size={15} aria-hidden /> : <Eye size={15} aria-hidden />}
          {shown ? "Cover" : "Read anyway"}
        </button>
      </div>
      {shown && <div className="arrive mt-3">{children}</div>}
    </div>
  );
}

export function Notice({ children, tone = "sage" }: { children: ReactNode; tone?: "sage" | "terra" | "slate" }) {
  const c = { sage: "bg-sage-100 text-sage-800", terra: "bg-terra-100 text-terra-800", slate: "bg-slate-100 text-slate-900" }[tone];
  return <div role="status" className={`arrive rounded-ctl px-4 py-3 text-[0.95rem] ${c}`}>{children}</div>;
}
