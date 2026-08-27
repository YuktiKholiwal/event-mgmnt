"use client";

import type { BasketWithItems, EventRow, SectionWithTasks } from "@/lib/types";
import { money } from "@/lib/format";

export default function BudgetView({
  event,
  sections,
  baskets,
}: {
  event: EventRow;
  sections: SectionWithTasks[];
  baskets: BasketWithItems[];
}) {
  const rows = sections
    .map((s) => ({
      key: s.id,
      icon: s.icon,
      label: s.title,
      estimate: s.tasks.reduce((n, t) => n + (t.cost_estimate ?? 0), 0),
      actual: s.tasks.reduce((n, t) => n + (t.cost_actual ?? 0), 0),
      priced: s.tasks.filter((t) => t.cost_estimate != null || t.cost_actual != null).length,
      count: s.tasks.length,
    }))
    .filter((r) => r.estimate > 0 || r.actual > 0);

  const basketEstimate = baskets.reduce(
    (n, b) => n + b.items.reduce((m, i) => m + (i.price ?? 0) * i.qty, 0),
    0,
  );
  const basketActual = baskets.reduce(
    (n, b) => n + b.items.filter((i) => i.purchased).reduce((m, i) => m + (i.price ?? 0) * i.qty, 0),
    0,
  );
  if (baskets.length > 0) {
    rows.push({
      key: "baskets",
      icon: "🎁",
      label: "Gift baskets",
      estimate: basketEstimate,
      actual: basketActual,
      priced: baskets.reduce((n, b) => n + b.items.length, 0),
      count: baskets.reduce((n, b) => n + b.items.length, 0),
    });
  }

  const estimate = rows.reduce((n, r) => n + r.estimate, 0);
  const actual = rows.reduce((n, r) => n + r.actual, 0);
  const budget = event.budget ?? 0;
  const max = Math.max(estimate, actual, budget, 1);
  const remaining = budget - Math.max(actual, 0);
  const unpriced = sections.flatMap((s) => s.tasks).filter((t) => t.cost_estimate == null && t.cost_actual == null);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card label="Budget" value={budget ? money(budget) : "Not set"} hint="what you decided to spend" />
        <Card label="Estimated" value={money(estimate)} hint="everything you've priced" />
        <Card label="Actually spent" value={money(actual)} hint="marked as paid" tone="text-amber" />
        <Card
          label={remaining >= 0 ? "Left to spend" : "Over budget"}
          value={budget ? money(Math.abs(remaining)) : "—"}
          hint={budget ? "against actual spend" : "set a budget to track"}
          tone={remaining >= 0 ? "text-mint" : "text-accent"}
        />
      </div>

      {budget > 0 && (
        <div className="card p-5 sm:p-6">
          <div className="mb-3.5 flex items-baseline justify-between text-[13px]">
            <span className="font-medium">Against your {money(budget)} budget</span>
            <span className={estimate > budget ? "text-accent" : "text-muted"}>
              {Math.round((estimate / budget) * 100)}% planned · {Math.round((actual / budget) * 100)}% spent
            </span>
          </div>
          <div className="relative h-7 w-full overflow-hidden rounded-xl bg-line">
            <div
              className="absolute inset-y-0 left-0 bg-ink/20 transition-[width] duration-700"
              style={{ width: `${Math.min(100, (estimate / Math.max(budget, estimate)) * 100)}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-amber transition-[width] duration-700"
              style={{ width: `${Math.min(100, (actual / Math.max(budget, estimate)) * 100)}%` }}
            />
            {estimate > budget && (
              <div
                className="absolute inset-y-0 w-0.5 bg-accent"
                style={{ left: `${(budget / estimate) * 100}%` }}
                title="budget line"
              />
            )}
          </div>
          <div className="mt-2 flex gap-4 text-[11px] text-faint">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber" /> spent
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-ink/25" /> estimated
            </span>
            {estimate > budget && (
              <span className="flex items-center gap-1.5 text-accent">
                <span className="h-2 w-2 rounded-full bg-accent" /> budget line
              </span>
            )}
          </div>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="card px-6 py-16 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-raised text-2xl">💸</div>
          <p className="mt-4 display-sm text-lg">Nothing priced yet</p>
          <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-muted">
            Open any task in the Plan tab and add an estimated cost. Totals roll up here by section, gift baskets
            included.
          </p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="flex items-center gap-3 border-b border-line-soft bg-raised/50 px-4 py-2.5 eyebrow">
            <span className="flex-1">Category</span>
            <span className="w-24 text-right">Estimated</span>
            <span className="w-24 text-right">Spent</span>
          </div>
          {rows
            .sort((a, b) => Math.max(b.estimate, b.actual) - Math.max(a.estimate, a.actual))
            .map((r) => (
              <div key={r.key} className="border-t border-line-soft/70 px-4 py-3.5 transition-colors first:border-t-0 hover:bg-raised/40">
                <div className="flex items-center gap-3">
                  <span>{r.icon}</span>
                  <span className="flex-1 truncate text-[13.5px]">{r.label}</span>
                  <span className="w-24 text-right text-[13px] tabular-nums text-muted">{money(r.estimate)}</span>
                  <span className="w-24 text-right text-[13px] font-medium tabular-nums">
                    {r.actual > 0 ? money(r.actual) : "—"}
                  </span>
                </div>
                {/* Same language as the summary bar: grey = estimated, amber = actually spent. */}
                <div className="relative mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-ink/20 transition-[width] duration-700"
                    style={{ width: `${(r.estimate / max) * 100}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-amber transition-[width] duration-700"
                    style={{ width: `${(r.actual / max) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          <div className="flex items-center gap-3 border-t border-line bg-raised/50 px-4 py-3.5 font-medium">
            <span className="flex-1">Total</span>
            <span className="w-24 text-right">{money(estimate)}</span>
            <span className="w-24 text-right">{money(actual)}</span>
          </div>
        </div>
      )}

      {unpriced.length > 0 && (
        <p className="text-[13px] text-faint">
          {unpriced.length} task{unpriced.length === 1 ? " has" : "s have"} no cost attached — the real total is
          probably higher than what&rsquo;s shown.
        </p>
      )}
    </div>
  );
}

function Card({ label, value, hint, tone = "text-ink" }: { label: string; value: string; hint: string; tone?: string }) {
  return (
    <div className="card px-4 py-4">
      <div className={`display text-2xl ${tone}`}>{value}</div>
      <div className="mt-2 text-[13px] font-medium">{label}</div>
      <div className="mt-0.5 text-[11.5px] text-faint">{hint}</div>
    </div>
  );
}
