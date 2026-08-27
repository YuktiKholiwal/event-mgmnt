import Link from "next/link";
import { listEvents } from "@/lib/queries";
import { templateFor, EVENT_TEMPLATES } from "@/lib/templates";
import { daysUntil } from "@/lib/suggest";
import { countdown, fmtDate, fmtDateLong, fmtTime, money } from "@/lib/format";

export const dynamic = "force-dynamic";

function Ring({ pct, size = 42 }: { pct: number; size?: number }) {
  const r = (size - 5) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth="3.5" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-mint)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      {size >= 56 && (
        <span className="absolute inset-0 grid place-items-center text-[11px] font-semibold tabular-nums text-muted">
          {Math.round(pct * 100)}%
        </span>
      )}
    </div>
  );
}

export default function Home() {
  const events = listEvents();
  const upcoming = events.filter((e) => {
    const d = daysUntil(e.date);
    return d === null || d >= 0;
  });
  const past = events.filter((e) => {
    const d = daysUntil(e.date);
    return d !== null && d < 0;
  });
  const next = upcoming.find((e) => e.date);

  if (events.length === 0) {
    return (
      <div className="rise">
        <div className="mx-auto max-w-2xl pt-4 text-center">
          <span className="chip">Nothing planned yet</span>
          <h1 className="mt-5 display text-[3.25rem] sm:text-[4rem]">
            Tell me what you&rsquo;re planning.
          </h1>
          <p className="mx-auto mt-5 max-w-lg text-[15px] leading-relaxed text-muted">
            Pick the kind of event and Confetti lays out everything it takes to pull off &mdash; food, decor, guests,
            gift baskets, timing &mdash; as a plan you can edit, cut down, or build on.
          </p>
        </div>
        <div className="mt-14">
          <p className="mb-4 eyebrow">
            Start with one of these
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {EVENT_TEMPLATES.slice(0, 12).map((t) => (
              <Link key={t.key} href={`/events/new?type=${t.key}`} className="card-link group p-5">
                <div className="text-2xl">{t.emoji}</div>
                <div className="mt-3 text-[14px] font-medium transition-colors group-hover:text-accent">{t.label}</div>
                <div className="mt-1 text-[12px] text-faint">{t.sections.length} sections planned</div>
              </Link>
            ))}
          </div>
          <Link
            href="/events/new"
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-accent transition hover:gap-2.5"
          >
            See all {EVENT_TEMPLATES.length} event types <span aria-hidden>→</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rise space-y-12">
      {next && (
        <section>
          <p className="mb-4 eyebrow">Up next</p>
          <Link href={`/events/${next.id}`} className="card-link block p-7 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div className="min-w-0">
                <div className="flex items-start gap-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-raised text-2xl">
                    {templateFor(next.type).emoji}
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate display text-3xl sm:text-4xl">
                      {next.title}
                    </h2>
                    <p className="mt-1 text-[13.5px] text-muted">
                      {fmtDateLong(next.date)}
                      {next.start_time ? ` · ${fmtTime(next.start_time)}` : ""}
                      {next.location ? ` · ${next.location}` : ""}
                    </p>
                  </div>
                </div>
                <div className="mt-7 flex flex-wrap gap-x-10 gap-y-4">
                  <Metric value={countdown(daysUntil(next.date))} label="Countdown" accent />
                  <Metric value={`${next.task_done}/${next.task_total}`} label="Tasks done" />
                  <Metric value={`${next.guest_yes}/${next.guest_total || next.guest_target || 0}`} label="Confirmed" />
                  <Metric value={String(next.basket_total)} label="Gift baskets" />
                  {next.budget ? <Metric value={money(next.budget)} label="Budget" /> : null}
                </div>
              </div>
              <Ring pct={next.task_total ? next.task_done / next.task_total : 0} size={76} />
            </div>
          </Link>
        </section>
      )}

      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <p className="eyebrow">
            All plans · {upcoming.length} upcoming
          </p>
          <Link href="/events/new" className="text-sm font-semibold text-accent transition hover:text-accent-deep">
            + New event
          </Link>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {upcoming.map((e) => {
            const tpl = templateFor(e.type);
            const pct = e.task_total ? e.task_done / e.task_total : 0;
            return (
              <Link key={e.id} href={`/events/${e.id}`} className="card-link group flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-raised text-xl">{tpl.emoji}</span>
                  <Ring pct={pct} />
                </div>
                <h3 className="mt-4 line-clamp-2 display-sm text-[17px] leading-snug transition-colors group-hover:text-accent">
                  {e.title}
                </h3>
                <p className="mt-1 text-[13px] text-muted">{fmtDate(e.date)}</p>
                <p className="mt-0.5 text-[13px] font-semibold text-accent">{countdown(daysUntil(e.date))}</p>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  <span className="chip">
                    {e.task_done}/{e.task_total} tasks
                  </span>
                  {e.guest_total > 0 && <span className="chip">{e.guest_yes} coming</span>}
                  {e.basket_total > 0 && (
                    <span className="chip">
                      {e.basket_total} basket{e.basket_total === 1 ? "" : "s"}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {past.length > 0 && (
        <section>
          <p className="mb-4 eyebrow">Already happened</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {past.map((e) => (
              <Link
                key={e.id}
                href={`/events/${e.id}`}
                className="flex items-center gap-3 rounded-xl border border-line-soft px-4 py-3 text-sm text-muted transition hover:border-line hover:bg-surface hover:text-ink"
              >
                <span>{templateFor(e.type).emoji}</span>
                <span className="flex-1 truncate">{e.title}</span>
                <span className="text-xs text-faint">{fmtDate(e.date)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Metric({ value, label, accent = false }: { value: string; label: string; accent?: boolean }) {
  return (
    <div>
      <div className={`text-[17px] font-semibold tabular-nums ${accent ? "text-accent" : "text-ink"}`}>{value}</div>
      <div className="mt-0.5 text-[11.5px] text-faint">{label}</div>
    </div>
  );
}
