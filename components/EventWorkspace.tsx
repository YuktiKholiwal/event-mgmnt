"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { BasketWithItems, EventRow, GuestRow, SectionWithTasks } from "@/lib/types";
import type { ShopItem } from "@/lib/queries";
import type { Suggestion } from "@/lib/suggest";
import type { BasketTemplate } from "@/lib/baskets";
import { countdown, fmtDateLong, fmtTime, money } from "@/lib/format";
import { deleteEventAction, updateEventAction } from "@/app/actions";
import { Bar, DeleteButton, btnGhost } from "./ui";
import PlanBoard from "./PlanBoard";
import GuestList from "./GuestList";
import BasketBoard from "./BasketBoard";
import BudgetView from "./BudgetView";
import SuggestionFeed from "./SuggestionFeed";
import ShoppingList from "./ShoppingList";
import InvitePanel from "./InvitePanel";
import OverviewPanel from "./OverviewPanel";

type Tab = "overview" | "plan" | "guests" | "gifts" | "shop" | "budget" | "ideas";

const TAB_IDS: Tab[] = ["overview", "plan", "guests", "gifts", "shop", "budget", "ideas"];

export default function EventWorkspace({
  event,
  template,
  sections,
  guests,
  baskets,
  suggestions,
  presets,
  days,
  dismissedCount,
  initialTab,
  shopItems,
}: {
  event: EventRow;
  template: { label: string; emoji: string };
  sections: SectionWithTasks[];
  guests: GuestRow[];
  baskets: BasketWithItems[];
  suggestions: Suggestion[];
  presets: BasketTemplate[];
  days: number | null;
  dismissedCount: number;
  initialTab?: string;
  shopItems: ShopItem[];
}) {
  const [tab, setTabState] = useState<Tab>(
    TAB_IDS.includes(initialTab as Tab) ? (initialTab as Tab) : "overview",
  );

  /** Keep the tab in the URL so a refresh, a bookmark, or a back button lands where you were. */
  function setTab(next: Tab) {
    setTabState(next);
    const url = new URL(window.location.href);
    if (next === "overview") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
  }
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();

  const tasks = sections.flatMap((s) => s.tasks);
  const done = tasks.filter((t) => t.done).length;
  const pct = tasks.length ? done / tasks.length : 0;
  const coming = guests.filter((g) => g.rsvp === "yes").reduce((n, g) => n + g.party_size, 0);

  const tabs: { id: Tab; label: string; badge?: number }[] = [
    { id: "overview", label: "Overview" },
    { id: "plan", label: "Plan", badge: tasks.length - done },
    { id: "guests", label: "Guests", badge: guests.length },
    { id: "gifts", label: "Gift Baskets", badge: baskets.length },
    { id: "shop", label: "Shopping", badge: shopItems.filter((i) => !i.bought).length },
    { id: "budget", label: "Budget" },
    { id: "ideas", label: "Ideas", badge: suggestions.length },
  ];

  return (
    <div className="rise">
      <Link href="/" className="inline-flex items-center gap-1.5 text-[13px] text-faint transition hover:text-ink">
        <span aria-hidden>←</span> All events
      </Link>

      {/* header */}
      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-raised text-3xl">
            {template.emoji}
          </span>
          <div className="min-w-0">
            <h1 className="display text-[2.5rem] sm:text-5xl">{event.title}</h1>
            <p className="mt-2 text-[13.5px] text-muted">
              {template.label} · {fmtDateLong(event.date)}
              {event.start_time ? ` · ${fmtTime(event.start_time)}` : ""}
              {event.location ? ` · ${event.location}` : ""}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px]">
              <span className="font-semibold text-accent">{countdown(days)}</span>
              <span className="text-muted">
                {done}/{tasks.length} done
              </span>
              {guests.length > 0 && <span className="text-muted">{coming} coming</span>}
              {event.budget ? <span className="text-muted">{money(event.budget)} budget</span> : null}
              {event.theme ? <span className="text-muted">Theme: {event.theme}</span> : null}
            </div>
          </div>
        </div>
        <button onClick={() => setEditing((v) => !v)} className={btnGhost}>
          {editing ? "Close" : "Event settings"}
        </button>
      </div>

      <div className="mt-6 max-w-md">
        <Bar pct={pct} />
      </div>

      {editing && (
        <div className="card mt-6 space-y-4 p-6 rise">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Title" defaultValue={event.title} onSave={(v) => save({ title: v })} />
            <Field label="Date" type="date" defaultValue={event.date ?? ""} onSave={(v) => save({ date: v })} />
            <Field
              label="Start time"
              type="time"
              defaultValue={event.start_time ?? ""}
              onSave={(v) => save({ start_time: v })}
            />
            <Field label="Location" defaultValue={event.location ?? ""} onSave={(v) => save({ location: v })} />
            <Field
              label="Guest target"
              type="number"
              defaultValue={event.guest_target?.toString() ?? ""}
              onSave={(v) => save({ guest_target: v ? Number(v) : null })}
            />
            <Field
              label="Budget"
              type="number"
              defaultValue={event.budget?.toString() ?? ""}
              onSave={(v) => save({ budget: v ? Number(v) : null })}
            />
            <Field label="Theme" defaultValue={event.theme ?? ""} onSave={(v) => save({ theme: v })} />
          </div>
          <div>
            <label className="mb-1.5 block eyebrow">Notes</label>
            <textarea
              defaultValue={event.notes ?? ""}
              onBlur={(e) => save({ notes: e.target.value })}
              rows={3}
              placeholder="Anything you want to remember about this one…"
              className="field resize-y"
            />
          </div>
          <div className="flex items-center justify-between border-t border-line-soft pt-4">
            <div className="flex gap-2">
              {(["planning", "confirmed", "done"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => save({ status: s })}
                  className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium capitalize transition ${
                    event.status === s ? "bg-ink text-bg shadow-sm" : "border border-line bg-surface text-muted hover:text-ink"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <DeleteButton onConfirm={() => start(() => deleteEventAction(event.id))} label="Delete event" />
          </div>
          {pending && <p className="text-xs text-faint">Saving…</p>}
          <p className="text-xs text-faint">
            Changing the date re-schedules every due date in the plan that came from the template.
          </p>
        </div>
      )}

      {/* tabs */}
      <div className="mt-8 -mx-1 overflow-x-auto px-1 pb-1">
        <div className="inline-flex gap-1 rounded-full border border-line bg-raised p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition ${
                tab === t.id ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
              }`}
            >
              {t.label}
              {t.badge ? (
                <span className={`ml-1.5 tabular-nums ${tab === t.id ? "text-accent" : "text-faint"}`}>{t.badge}</span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        {tab === "overview" && (
          <OverviewPanel
            event={event}
            sections={sections}
            guests={guests}
            baskets={baskets}
            suggestions={suggestions}
            days={days}
            onGo={setTab}
            eventId={event.id}
          />
        )}
        {tab === "plan" && <PlanBoard eventId={event.id} eventDate={event.date} sections={sections} />}
        {tab === "guests" && (
          <div className="space-y-5">
            <InvitePanel event={event} guests={guests} shareToken={event.share_token} />
            <GuestList eventId={event.id} guests={guests} target={event.guest_target} />
          </div>
        )}
        {tab === "gifts" && <BasketBoard eventId={event.id} baskets={baskets} presets={presets} guests={guests} />}
        {tab === "shop" && <ShoppingList eventId={event.id} items={shopItems} />}
        {tab === "budget" && <BudgetView event={event} sections={sections} baskets={baskets} />}
        {tab === "ideas" && (
          <SuggestionFeed eventId={event.id} suggestions={suggestions} dismissedCount={dismissedCount} />
        )}
      </div>
    </div>
  );

  function save(patch: Record<string, unknown>) {
    start(() => updateEventAction(event.id, patch));
  }
}

function Field({
  label,
  defaultValue,
  type = "text",
  onSave,
}: {
  label: string;
  defaultValue: string;
  type?: string;
  onSave: (v: string) => void;
}) {
  return (
    <div>
      <label className="mb-1.5 block eyebrow">{label}</label>
      <input
        type={type}
        defaultValue={defaultValue}
        onBlur={(e) => {
          if (e.target.value !== defaultValue) onSave(e.target.value);
        }}
        className="field"
      />
    </div>
  );
}
