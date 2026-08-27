"use client";

import { useOptimistic, useState, useTransition } from "react";
import type { BasketWithItems, EventRow, GuestRow, SectionWithTasks, TaskRow } from "@/lib/types";
import type { Suggestion } from "@/lib/suggest";
import { daysUntil } from "@/lib/suggest";
import { countdown, fmtDate, money } from "@/lib/format";
import {
  acceptSuggestionAction,
  dismissSuggestionAction,
  resetSuggestionsAction,
  updateTaskAction,
} from "@/app/actions";
import { Bar, btnGhost } from "./ui";

type Tab = "plan" | "guests" | "buy" | "budget";

export default function NowPanel({
  event,
  sections,
  guests,
  baskets,
  suggestions,
  days,
  toBuy,
  dismissedCount,
  onGo,
}: {
  event: EventRow;
  sections: SectionWithTasks[];
  guests: GuestRow[];
  baskets: BasketWithItems[];
  suggestions: Suggestion[];
  days: number | null;
  toBuy: number;
  dismissedCount: number;
  onGo: (tab: Tab) => void;
}) {
  const [showAllIdeas, setShowAllIdeas] = useState(false);
  const [, start] = useTransition();

  const tasks = sections.flatMap((s) => s.tasks);
  const open = tasks.filter((t) => !t.done);
  const done = tasks.length - open.length;
  const pct = tasks.length ? done / tasks.length : 0;

  // The whole point of this view: a short, honest list of what's actually live.
  const scored = open
    .map((t) => ({ t, d: t.due_date ? daysUntil(t.due_date) : null }))
    .filter(({ d, t }) => (d !== null && d <= 7) || t.priority === "high");
  scored.sort((a, b) => {
    if (a.d === null) return 1;
    if (b.d === null) return -1;
    return a.d - b.d;
  });
  const focus = scored.slice(0, 6);
  const alerts = suggestions.filter((s) => s.tone === "urgent");
  const ideas = suggestions.filter((s) => s.tone !== "urgent");
  const shownIdeas = showAllIdeas ? ideas : ideas.slice(0, 2);

  const coming = guests.filter((g) => g.rsvp === "yes").reduce((n, g) => n + g.party_size, 0);
  const noReply = guests.filter((g) => g.rsvp === "pending").length;
  const spent = tasks.reduce((n, t) => n + (t.cost_actual ?? t.cost_estimate ?? 0), 0);

  return (
    <div className="space-y-5">
      {/* one line telling you where you stand */}
      <div className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{event.date ? "Countdown" : "No date yet"}</p>
            <p className="display mt-1 text-[2rem]">{countdown(days)}</p>
            <p className="mt-1 text-[13px] text-muted">
              {tasks.length === 0
                ? "Your plan is empty — add a section to start."
                : open.length === 0
                  ? "Everything is ticked off. Enjoy it."
                  : `${open.length} thing${open.length === 1 ? "" : "s"} left of ${tasks.length}`}
            </p>
          </div>
          <div className="min-w-[180px] flex-1 sm:max-w-xs">
            <div className="mb-1.5 flex justify-between text-[11.5px] text-faint">
              <span>Progress</span>
              <span className="tabular-nums">{Math.round(pct * 100)}%</span>
            </div>
            <Bar pct={pct} />
          </div>
        </div>
      </div>

      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.slice(0, 2).map((s) => (
            <div key={s.key} className="card flex items-start gap-3 border-accent/30 p-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-accent/10 text-sm">⚠️</span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold leading-snug">{s.title}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{s.reason}</p>
              </div>
              <button
                onClick={() => start(() => dismissSuggestionAction(event.id, s.key))}
                className="shrink-0 rounded-full px-2.5 py-1 text-[11px] text-faint transition hover:bg-raised hover:text-ink"
              >
                Got it
              </button>
            </div>
          ))}
        </div>
      )}

      {/* the list you came here for — tickable in place */}
      <div className="card overflow-hidden">
        <div className="flex items-baseline justify-between px-5 pb-1 pt-5">
          <h3 className="display-sm text-lg">On your plate</h3>
          <button onClick={() => onGo("plan")} className="text-[12px] font-semibold text-accent hover:text-accent-deep">
            All {tasks.length} tasks →
          </button>
        </div>
        <p className="px-5 pb-3 text-[12.5px] text-muted">
          {focus.length > 0
            ? "Due this week or flagged as important. Tick them off right here."
            : open.length > 0
              ? "Nothing due this week — you're ahead."
              : "Nothing left to do."}
        </p>

        {focus.length > 0 ? (
          <div className="border-t border-line-soft">
            {focus.map(({ t, d }) => (
              <FocusRow key={t.id} eventId={event.id} task={t} days={d} />
            ))}
          </div>
        ) : (
          open.length > 0 && (
            <div className="border-t border-line-soft px-5 py-6 text-center">
              <p className="text-[13px] text-muted">
                {open.length} task{open.length === 1 ? "" : "s"} waiting further out.
              </p>
              <button onClick={() => onGo("plan")} className={`${btnGhost} mt-3`}>
                Open the plan
              </button>
            </div>
          )
        )}
      </div>

      {/* where everything else lives */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile
          label="Guests"
          value={guests.length ? `${coming} coming` : "None yet"}
          hint={guests.length ? (noReply ? `${noReply} not replied` : "all replied") : "add your list"}
          onClick={() => onGo("guests")}
        />
        <Tile
          label="To buy"
          value={toBuy > 0 ? `${toBuy} item${toBuy === 1 ? "" : "s"}` : "Nothing"}
          hint={baskets.length ? `${baskets.length} basket${baskets.length === 1 ? "" : "s"}` : "no baskets yet"}
          onClick={() => onGo("buy")}
        />
        <Tile
          label="Budget"
          value={event.budget ? money(event.budget) : "Not set"}
          hint={event.budget ? `${money(spent)} planned` : "set one to track"}
          onClick={() => onGo("budget")}
        />
        <Tile
          label="Where"
          value={event.location || "Not decided"}
          hint={event.theme || "no theme"}
          onClick={() => onGo("plan")}
        />
      </div>

      {/* ideas, in the open rather than behind a tab */}
      {ideas.length === 0 && dismissedCount > 0 && (
        <button onClick={() => start(() => resetSuggestionsAction(event.id))} className={btnGhost}>
          Bring back {dismissedCount} dismissed idea{dismissedCount === 1 ? "" : "s"}
        </button>
      )}

      {ideas.length > 0 && (
        <div>
          <div className="mb-3 flex items-baseline justify-between">
            <h3 className="display-sm text-lg">Worth thinking about</h3>
            <span className="text-[11.5px] text-faint">{ideas.length} in total</span>
          </div>
          <div className="grid gap-2.5 lg:grid-cols-2">
            {shownIdeas.map((s) => (
              <IdeaCard key={s.key} eventId={event.id} s={s} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {ideas.length > 2 && (
              <button onClick={() => setShowAllIdeas((v) => !v)} className={btnGhost}>
                {showAllIdeas ? "Show fewer" : `Show all ${ideas.length} ideas`}
              </button>
            )}
            {dismissedCount > 0 && (
              <button onClick={() => start(() => resetSuggestionsAction(event.id))} className={btnGhost}>
                Bring back {dismissedCount} dismissed
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function FocusRow({ eventId, task, days }: { eventId: string; task: TaskRow; days: number | null }) {
  const [done, setDone] = useOptimistic(!!task.done);
  const [, start] = useTransition();
  const late = days !== null && days < 0;
  const today = days === 0;

  return (
    <label className="group flex cursor-pointer items-center gap-3.5 border-t border-line-soft/70 px-5 py-3 transition-colors first:border-t-0 hover:bg-raised/50">
      <button
        onClick={() =>
          start(async () => {
            setDone(!done);
            await updateTaskAction(eventId, task.id, { done: done ? 0 : 1 });
          })
        }
        className={`grid h-[20px] w-[20px] shrink-0 place-items-center rounded-md border text-[11px] transition ${
          done ? "border-mint bg-mint text-white" : "border-line bg-surface group-hover:border-mint"
        }`}
        aria-label={done ? "Mark not done" : "Mark done"}
      >
        {done ? "✓" : ""}
      </button>
      <span className={`flex-1 text-[14px] leading-snug ${done ? "text-faint line-through" : ""}`}>{task.title}</span>
      {task.priority === "high" && !done && (
        <span className="shrink-0 rounded-full border border-accent/25 bg-accent/10 px-2 py-px text-[10px] font-medium text-accent">
          key
        </span>
      )}
      <span
        className={`shrink-0 text-[11.5px] tabular-nums ${late ? "text-accent" : today ? "text-amber" : "text-faint"}`}
      >
        {task.due_date ? (today ? "Today" : fmtDate(task.due_date)) : "—"}
      </span>
    </label>
  );
}

function IdeaCard({ eventId, s }: { eventId: string; s: Suggestion }) {
  const [gone, setGone] = useState(false);
  const [, start] = useTransition();
  if (gone) return null;

  return (
    <div className="card p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-raised text-sm">
          {s.kind === "basket" ? "🎁" : s.kind === "tip" ? "💡" : (s.sectionIcon ?? "📌")}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-medium leading-snug">{s.title}</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{s.reason}</p>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        {s.kind !== "tip" && (
          <button
            onClick={() => {
              setGone(true);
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
            }}
            className="rounded-full bg-accent px-3.5 py-1.5 text-[12px] font-semibold text-white transition hover:bg-accent-deep active:scale-[0.98]"
          >
            {s.kind === "basket" ? "Build it" : "Add to plan"}
          </button>
        )}
        <button
          onClick={() => {
            setGone(true);
            start(() => dismissSuggestionAction(eventId, s.key));
          }}
          className="rounded-full px-3.5 py-1.5 text-[12px] font-medium text-faint transition hover:bg-raised hover:text-ink"
        >
          {s.kind === "tip" ? "Got it" : "Not this one"}
        </button>
      </div>
    </div>
  );
}

function Tile({ label, value, hint, onClick }: { label: string; value: string; hint: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="card-link block w-full p-4 text-left">
      <div className="eyebrow">{label}</div>
      <div className="mt-1.5 truncate text-[15px] font-semibold">{value}</div>
      <div className="truncate text-[12px] text-muted">{hint}</div>
    </button>
  );
}
