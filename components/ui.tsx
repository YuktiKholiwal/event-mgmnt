"use client";

import { useState } from "react";

export const btnPrimary =
  "rounded-full bg-accent px-3.5 py-1.5 text-[13px] font-semibold text-white transition hover:bg-accent-deep active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-line disabled:text-faint";
export const btnGhost =
  "rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-medium text-muted shadow-sm transition hover:border-line hover:bg-raised hover:text-ink active:scale-[0.98] disabled:opacity-40";
export const btnTiny =
  "rounded-full px-2.5 py-1 text-[11px] font-medium text-faint transition hover:bg-raised hover:text-ink";

/** Tinted label. Semantic colours stay legible on paper via a 10% wash. */
export function Pill({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "amber" | "mint" | "accent";
}) {
  const tones: Record<string, string> = {
    neutral: "border-line bg-raised text-muted",
    amber: "border-amber/25 bg-amber/10 text-amber",
    mint: "border-mint/25 bg-mint/10 text-mint",
    accent: "border-accent/25 bg-accent/10 text-accent",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

/** Two-click delete so nothing disappears by accident. */
export function DeleteButton({
  onConfirm,
  label = "Delete",
  className = "",
}: {
  onConfirm: () => void;
  label?: string;
  className?: string;
}) {
  const [armed, setArmed] = useState(false);
  return (
    <button
      onClick={() => {
        if (armed) onConfirm();
        else {
          setArmed(true);
          setTimeout(() => setArmed(false), 3000);
        }
      }}
      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
        armed ? "bg-accent/12 text-accent" : "text-faint hover:bg-accent/10 hover:text-accent"
      } ${className}`}
    >
      {armed ? "Sure?" : label}
    </button>
  );
}

export function Empty({ icon, title, hint }: { icon: string; title: string; hint: string }) {
  return (
    <div className="card px-6 py-16 text-center">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-raised text-2xl">{icon}</div>
      <p className="mt-4 display-sm text-lg">{title}</p>
      <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-muted">{hint}</p>
    </div>
  );
}

export function Bar({ pct, tone = "mint" }: { pct: number; tone?: "mint" | "amber" | "accent" }) {
  const fills = {
    mint: "bg-mint",
    amber: "bg-amber",
    accent: "bg-accent",
  } as const;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-line">
      <div
        className={`h-full rounded-full transition-[width] duration-500 ${fills[tone]}`}
        style={{ width: `${Math.min(100, Math.max(0, pct * 100))}%` }}
      />
    </div>
  );
}
