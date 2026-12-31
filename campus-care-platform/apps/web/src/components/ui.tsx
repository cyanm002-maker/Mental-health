import type { ReactNode } from "react";

export function Notice({
  children,
  tone = "sage",
}: {
  children: ReactNode;
  tone?: "sage" | "terra" | "slate";
}) {
  const c = {
    sage: "bg-sage-100 text-sage-800",
    terra: "bg-terra-100 text-terra-800",
    slate: "bg-slate-100 text-slate-900",
  }[tone];
  return (
    <div role="status" className={`arrive rounded-ctl px-4 py-3 text-[0.95rem] ${c}`}>
      {children}
    </div>
  );
}
