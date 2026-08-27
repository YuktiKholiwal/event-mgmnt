"use client";

import type { BasketWithItems, EventRow, GuestRow, SectionWithTasks } from "@/lib/types";
import type { Suggestion } from "@/lib/suggest";
import { daysUntil } from "@/lib/suggest";
import { countdown, fmtDate, money } from "@/lib/format";
import { Bar } from "./ui";

export default function OverviewPanel({
  event,
  sections,
  guests,
  baskets,
  suggestions,
  days,
  onGo,
  eventId,
}: {
  event: EventRow;
  sections: SectionWithTasks[];
  guests: GuestRow[];
  baskets: BasketWithItems[];
  suggestions: Suggestion[];
  days: number | null;
  onGo: (tab: "plan" | "guests" | "gifts" | "shop" | "budget" | "ideas") => void;
  eventId: string;
}) {
  const tasks = sections.flatMap((s) => s.tasks);
  const open = tasks.filter((t) => !t.done);
  const done = tasks.length - open.length;

  const upNext = open
    .filter((t) => t.due_date)
    .sort((a, b) => (a.due_date! < b.due_date! ? -1 : 1))
    .slice(0, 7);
  const noDate = open.filter((t) => !t.due_date);
  const keyItems = open.filter((t) => t.priority === "high").slice(0, 5);
  const urgent = suggestions.filter((s) => s.tone === "urgent").slice(0, 3);

  const coming = guests.filter((g) => g.rsvp === "yes").reduce((n, g) => n + g.party_size, 0);
  const pending = guests.filter((g) => g.rsvp === "pending").length;
  const basketItems = baskets.reduce((n, b) => n + b.items.length, 0);
  const basketBought = baskets.reduce((n, b) => n + b.items.filter((i) => i.purchased).length, 0);
  const estimate = tasks.reduce((n, t) => n + (t.cost_actual ?? t.cost_estimate ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* things you can actually do right now, not just look at */}
      <div className="flex flex-wrap gap-2">
        <button onClick={() => onGo("guests")} className={actionCls}>
          <span aria-hidden>📨</span> Invite &amp; collect RSVPs
        </button>
        <button onClick={() => onGo("shop")} className={actionCls}>
          <span aria-hidden>🛒</span> Shopping list
        </button>
        <a href={`/api/calendar/${eventId}`} className={actionCls}>
          <span aria-hidden>📅</span> Add to calendar
        </a>
        <a href={`/api/calendar/${eventId}?tasks=1`} className={actionCls}>
          <span aria-hidden>⏰</span> Export plan with due dates
        </a>
      </div>

      {urgent.length > 0 && (
        <div className="space-y-2">
          {urgent.map((s) => (
            <button
              key={s.key}
              onClick={() => onGo("ideas")}
              className="card-link flex w-full items-start gap-3 border-accent/30 p-4 text-left"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-accent/10 text-sm">⚠️</span>
              <div>
                <p className="text-[14px] font-medium leading-snug">{s.title}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{s.reason}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="card p-5 sm:p-6">
          <div className="mb-5 flex items-baseline justify-between">
            <h3 className="display-sm text-lg">What&rsquo;s next</h3>
            <button onClick={() => onGo("plan")} className="text-[12px] font-semibold text-accent transition hover:text-accent-deep">
              Open the full plan →
            </button>
          </div>

          {upNext.length === 0 && noDate.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-faint">
              {tasks.length === 0 ? "Your plan is empty." : "Everything is ticked off. Nicely done."}
            </p>
          ) : (
            <ul className="space-y-3">
              {upNext.map((t) => {
                const d = daysUntil(t.due_date);
                const late = d !== null && d < 0;
                const soon = d !== null && d >= 0 && d <= 3;
                return (
                  <li key={t.id} className="flex items-start gap-3">
                    <span
                      className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                        late ? "bg-accent" : soon ? "bg-amber" : "bg-line"
                      }`}
                    />
                    <span className="flex-1 text-[13.5px] leading-snug">{t.title}</span>
                    <span className={`shrink-0 text-[11px] tabular-nums ${late ? "text-accent" : soon ? "text-amber" : "text-faint"}`}>
                      {fmtDate(t.due_date)}
                    </span>
                  </li>
                );
              })}
              {upNext.length === 0 && (
                <li className="text-[13px] text-faint">Nothing scheduled — {noDate.length} tasks have no due date.</li>
              )}
            </ul>
          )}

          {keyItems.length > 0 && (
            <div className="mt-6 border-t border-line-soft pt-5">
              <p className="mb-2 eyebrow">
                The ones that matter most
              </p>
              <ul className="space-y-1.5">
                {keyItems.map((t) => (
                  <li key={t.id} className="flex items-center gap-2 text-[13px]">
                    <span className="rounded-full border border-accent/25 bg-accent/10 px-2 py-px text-[10px] font-medium text-accent">
                      key
                    </span>
                    <span className="truncate">{t.title}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <Tile
            label="The plan"
            main={`${done} of ${tasks.length} done`}
            sub={open.length ? `${open.length} still open` : "all clear"}
            pct={tasks.length ? done / tasks.length : 0}
            onClick={() => onGo("plan")}
          />
          <Tile
            label="Guests"
            main={guests.length ? `${coming} coming` : "Nobody added yet"}
            sub={
              guests.length
                ? `${guests.length} invited${pending ? ` · ${pending} ${pending === 1 ? "hasn't" : "haven't"} replied` : ""}`
                : "add your list to track RSVPs"
            }
            pct={guests.length ? (guests.length - pending) / guests.length : 0}
            onClick={() => onGo("guests")}
          />
          <Tile
            label="Gift baskets"
            main={baskets.length ? `${baskets.length} basket${baskets.length === 1 ? "" : "s"}` : "None yet"}
            sub={basketItems ? `${basketBought}/${basketItems} items bought` : "start from a ready-made one"}
            pct={basketItems ? basketBought / basketItems : 0}
            onClick={() => onGo("gifts")}
          />
          <Tile
            label="Budget"
            main={event.budget ? `${money(estimate)} of ${money(event.budget)}` : money(estimate)}
            sub={event.budget ? "planned against budget" : "no budget set"}
            pct={event.budget ? Math.min(1, estimate / event.budget) : 0}
            tone={event.budget && estimate > event.budget ? "accent" : "mint"}
            onClick={() => onGo("budget")}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card p-5 sm:p-6">
          <h3 className="mb-4 display-sm text-lg">Sections in this plan</h3>
          <div className="space-y-2">
            {sections.map((s) => {
              const d = s.tasks.filter((t) => t.done).length;
              return (
                <button
                  key={s.id}
                  onClick={() => onGo("plan")}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition hover:bg-raised"
                >
                  <span>{s.icon}</span>
                  <span className="flex-1 truncate text-[13px]">{s.title}</span>
                  <span className="w-12">
                    <Bar pct={s.tasks.length ? d / s.tasks.length : 0} />
                  </span>
                  <span className="w-10 text-right text-[11px] tabular-nums text-faint">
                    {d}/{s.tasks.length}
                  </span>
                </button>
              );
            })}
            {sections.length === 0 && <p className="text-[13px] text-faint">No sections yet.</p>}
          </div>
        </div>

        <div className="card p-5 sm:p-6">
          <h3 className="display-sm text-lg">The details</h3>
          <dl className="mt-4 space-y-3 text-[13px]">
            <Row k="When" v={`${fmtDate(event.date)} · ${countdown(days)}`} />
            <Row k="Where" v={event.location || "Not decided"} />
            <Row k="Theme" v={event.theme || "None"} />
            <Row k="Target guests" v={event.guest_target ? String(event.guest_target) : "Not set"} />
            <Row k="Status" v={event.status} caps />
          </dl>
          {event.notes && (
            <p className="mt-5 whitespace-pre-wrap border-t border-line-soft pt-4 text-[13px] leading-relaxed text-muted">
              {event.notes}
            </p>
          )}
          {suggestions.length > 0 && (
            <button
              onClick={() => onGo("ideas")}
              className="mt-5 w-full rounded-lg border border-accent/30 bg-accent/8 px-3 py-2 text-[12.5px] font-semibold text-accent transition hover:bg-accent/15"
            >
              {suggestions.length} suggestion{suggestions.length === 1 ? "" : "s"} for this event →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const actionCls =
  "inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2 text-[13px] font-medium text-ink shadow-sm transition hover:border-accent hover:text-accent active:scale-[0.98]";

function Tile({
  label,
  main,
  sub,
  pct,
  tone = "mint",
  onClick,
}: {
  label: string;
  main: string;
  sub: string;
  pct: number;
  tone?: "mint" | "amber" | "accent";
  onClick: () => void;
}) {
  return (
    <button onClick={onClick} className="card-link block w-full p-4 text-left">
      <div className="eyebrow">{label}</div>
      <div className="mt-1.5 text-[15px] font-medium">{main}</div>
      <div className="mb-3 text-[12px] text-muted">{sub}</div>
      <Bar pct={pct} tone={tone} />
    </button>
  );
}

function Row({ k, v, caps = false }: { k: string; v: string; caps?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-faint">{k}</dt>
      <dd className={`truncate text-right ${caps ? "capitalize" : ""}`}>{v}</dd>
    </div>
  );
}
