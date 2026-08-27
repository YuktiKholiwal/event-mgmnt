"use client";

import { useState, useTransition } from "react";
import type { Suggestion } from "@/lib/suggest";
import { acceptSuggestionAction, dismissSuggestionAction, resetSuggestionsAction } from "@/app/actions";
import { btnGhost } from "./ui";

const GROUPS = [
  {
    tone: "urgent" as const,
    title: "Needs attention",
    blurb: "Time-sensitive — these change what you should do today.",
    accent: "border-accent/30", dot: "bg-accent", tint: "bg-accent/10",
  },
  {
    tone: "gap" as const,
    title: "Gaps in your plan",
    blurb: "Things this event usually needs that you haven't covered.",
    accent: "border-amber/30", dot: "bg-amber", tint: "bg-amber/10",
  },
  {
    tone: "idea" as const,
    title: "Ideas worth stealing",
    blurb: "Optional, but they tend to make the day go better.",
    accent: "border-line", dot: "bg-faint", tint: "bg-raised",
  },
];

export default function SuggestionFeed({
  eventId,
  suggestions,
  dismissedCount,
}: {
  eventId: string;
  suggestions: Suggestion[];
  dismissedCount: number;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const [limit, setLimit] = useState(12);

  function accept(s: Suggestion) {
    setBusy(s.key);
    start(() =>
      acceptSuggestionAction(eventId, {
        key: s.key,
        kind: s.kind,
        title: s.title,
        notes: s.notes,
        sectionTitle: s.sectionTitle,
        sectionIcon: s.sectionIcon,
        offset: s.offset,
        basketKey: s.basketKey,
      }),
    );
  }

  function dismiss(key: string) {
    setBusy(key);
    start(() => dismissSuggestionAction(eventId, key));
  }

  if (suggestions.length === 0) {
    return (
      <div className="card px-6 py-16 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-raised text-2xl">✨</div>
        <p className="mt-4 display-sm text-lg">You&rsquo;ve been through everything</p>
        <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-muted">
          New ideas appear as the date gets closer, guests reply, and your budget fills in.
        </p>
        {dismissedCount > 0 && (
          <button onClick={() => start(() => resetSuggestionsAction(eventId))} className={`${btnGhost} mt-5`}>
            Bring back {dismissedCount} dismissed
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <p className="max-w-2xl text-[13.5px] leading-relaxed text-muted">
        Built from your event type, the date, your guest list, and what&rsquo;s already in the plan. Add what fits,
        dismiss what doesn&rsquo;t.
      </p>

      {GROUPS.map((g) => {
        const items = suggestions.filter((s) => s.tone === g.tone).slice(0, g.tone === "idea" ? limit : 50);
        if (items.length === 0) return null;
        const totalInGroup = suggestions.filter((s) => s.tone === g.tone).length;
        return (
          <section key={g.tone}>
            <div className="mb-3">
              <h3 className="flex items-center gap-2 text-sm font-medium">
                <span className={`h-1.5 w-1.5 rounded-full ${g.dot}`} />
                {g.title} <span className="text-faint tabular-nums">{totalInGroup}</span>
              </h3>
              <p className="mt-1 pl-3.5 text-[12px] text-faint">{g.blurb}</p>
            </div>
            <div className="grid gap-2.5 lg:grid-cols-2">
              {items.map((s) => (
                <div
                  key={s.key}
                  className={`card p-4 transition ${g.accent} ${busy === s.key ? "opacity-40" : ""}`}
                >
                  <div className="flex items-start gap-3">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl text-sm ${g.tint}`}>
                      {s.kind === "basket" ? "🎁" : s.kind === "tip" ? "💡" : (s.sectionIcon ?? "📌")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-medium leading-snug">{s.title}</p>
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{s.reason}</p>
                      {s.kind === "task" && s.sectionTitle && (
                        <p className="mt-2 text-[11px] text-faint">→ goes under {s.sectionTitle}</p>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    {s.kind !== "tip" && (
                      <button
                        onClick={() => accept(s)}
                        disabled={busy === s.key}
                        className="rounded-full bg-accent px-3.5 py-1.5 text-[12px] font-semibold text-white transition hover:bg-accent-deep active:scale-[0.98] disabled:bg-line disabled:text-faint"
                      >
                        {s.kind === "basket" ? "Build this basket" : "Add to plan"}
                      </button>
                    )}
                    <button
                      onClick={() => dismiss(s.key)}
                      disabled={busy === s.key}
                      className="rounded-full px-3.5 py-1.5 text-[12px] font-medium text-faint transition hover:bg-raised hover:text-ink disabled:opacity-40"
                    >
                      {s.kind === "tip" ? "Got it" : "Not for this one"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {g.tone === "idea" && totalInGroup > limit && (
              <button onClick={() => setLimit((l) => l + 12)} className={`${btnGhost} mt-3`}>
                Show more ideas ({totalInGroup - limit} left)
              </button>
            )}
          </section>
        );
      })}

      {dismissedCount > 0 && (
        <button onClick={() => start(() => resetSuggestionsAction(eventId))} className={btnGhost}>
          Bring back {dismissedCount} dismissed
        </button>
      )}
    </div>
  );
}
