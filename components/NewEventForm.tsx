"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { CATEGORIES, EVENT_TEMPLATES, templateFor } from "@/lib/templates";
import { basketsForType } from "@/lib/baskets";
import { createEventAction } from "@/app/actions";

export default function NewEventForm({ initialType }: { initialType: string | null }) {
  const [type, setType] = useState<string | null>(initialType);
  const [query, setQuery] = useState("");
  const [pending, start] = useTransition();

  // Arriving via ?type=… skips choose(), so seed the same defaults it would have set.
  const [title, setTitle] = useState(initialType ? templateFor(initialType).label : "");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [location, setLocation] = useState("");
  const [guests, setGuests] = useState(initialType ? String(templateFor(initialType).defaultGuests) : "");
  const [budget, setBudget] = useState("");
  const [theme, setTheme] = useState("");

  const tpl = type ? templateFor(type) : null;
  const taskCount = tpl?.sections.reduce((n, s) => n + s.tasks.length, 0) ?? 0;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return EVENT_TEMPLATES;
    return EVENT_TEMPLATES.filter(
      (t) => t.label.toLowerCase().includes(q) || t.blurb.toLowerCase().includes(q) || t.category.toLowerCase().includes(q),
    );
  }, [query]);

  function choose(key: string) {
    setType(key);
    const t = templateFor(key);
    if (!title.trim()) setTitle(t.label);
    if (!guests) setGuests(String(t.defaultGuests));
  }

  function submit() {
    if (!type || !title.trim()) return;
    start(() =>
      createEventAction({
        title: title.trim(),
        type,
        date: date || null,
        start_time: time || null,
        location: location.trim() || null,
        guest_target: guests ? Number(guests) : null,
        budget: budget ? Number(budget) : null,
        theme: theme.trim() || null,
      }),
    );
  }

  /* ---------- step 1: pick the event type ---------- */
  if (!type) {
    return (
      <div className="rise">
        <Link href="/" className="text-sm text-faint hover:text-ink">
          ← Back
        </Link>
        <h1 className="mt-5 display text-[2.5rem] sm:text-5xl">What are you planning?</h1>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">
          Pick the closest match. You get a full plan built for it, and every piece of it is yours to edit.
        </p>
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search — birthday, diwali, dinner, trip…"
          className="field mt-7 max-w-sm"
        />
        <div className="mt-8 space-y-8">
          {CATEGORIES.map((cat) => {
            const items = filtered.filter((t) => t.category === cat);
            if (items.length === 0) return null;
            return (
              <div key={cat}>
                <p className="mb-3.5 eyebrow">{cat}</p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((t) => (
                    <button
                      key={t.key}
                      onClick={() => choose(t.key)}
                      className="card-link group p-5 text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-raised text-lg">{t.emoji}</span>
                        <span className="font-medium transition-colors group-hover:text-accent">{t.label}</span>
                      </div>
                      <p className="mt-3 text-[13px] leading-relaxed text-muted">{t.blurb}</p>
                      <p className="mt-3 text-[11.5px] text-faint">
                        {t.sections.length} sections · {t.sections.reduce((n, s) => n + s.tasks.length, 0)} starter tasks
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <p className="text-sm text-muted">
              Nothing matches &ldquo;{query}&rdquo; —{" "}
              <button onClick={() => choose("custom")} className="font-medium text-accent hover:text-accent-deep">
                start from a blank plan
              </button>
              .
            </p>
          )}
        </div>
      </div>
    );
  }

  /* ---------- step 2: details + preview ---------- */
  return (
    <div className="rise">
      <button onClick={() => setType(null)} className="text-sm text-faint hover:text-ink">
        ← Pick a different event
      </button>

      <div className="mt-5 flex items-center gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-raised text-3xl">{tpl!.emoji}</span>
        <div>
          <h1 className="display text-3xl">{tpl!.label}</h1>
          <p className="text-sm text-muted">{tpl!.blurb}</p>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="card space-y-4 p-6 sm:p-7">
          <div>
            <label className="mb-1.5 block eyebrow">
              What&rsquo;s it called?
            </label>
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Maya's 30th"
              className="field"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block eyebrow">Date</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field" />
            </div>
            <div>
              <label className="mb-1.5 block eyebrow">
                Start time
              </label>
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="field" />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block eyebrow">Where</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Home, the backyard, Ravi's place…"
              className="field"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block eyebrow">
                Guests (roughly)
              </label>
              <input
                type="number"
                min={1}
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                className="field"
              />
            </div>
            <div>
              <label className="mb-1.5 block eyebrow">Budget</label>
              <input
                type="number"
                min={0}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="500"
                className="field"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block eyebrow">
              Theme <span className="font-normal normal-case text-faint">(optional)</span>
            </label>
            <input
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="Garden party, black & gold, 90s…"
              className="field"
            />
          </div>

          <button
            onClick={submit}
            disabled={pending || !title.trim()}
            className="w-full rounded-full bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:bg-accent-deep active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-line disabled:text-faint"
          >
            {pending ? "Building your plan…" : `Build my plan (${taskCount} tasks)`}
          </button>
          <p className="text-center text-xs text-faint">
            Everything below gets created for you. Delete what you don&rsquo;t need.
          </p>
        </div>

        <div>
          <p className="mb-3.5 eyebrow">
            Your plan will include · {tpl!.sections.length} sections, {taskCount} tasks
          </p>
          <div className="space-y-2">
            {tpl!.sections.map((s) => (
              <details key={s.title} className="card overflow-hidden">
                <summary className="flex cursor-pointer list-none items-center gap-2.5 px-4 py-3 text-sm transition hover:bg-raised">
                  <span>{s.icon}</span>
                  <span className="flex-1 font-medium">{s.title}</span>
                  <span className="text-xs text-faint">{s.tasks.length}</span>
                </summary>
                <ul className="border-t border-line-soft bg-raised/50 px-4 py-3">
                  {s.tasks.map((t) => (
                    <li key={t.title} className="flex gap-2 py-1 text-[13px] text-muted">
                      <span className="text-faint">·</span>
                      <span>{t.title}</span>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
          <p className="mt-7 mb-3 eyebrow">
            Gift baskets ready for this
          </p>
          <div className="flex flex-wrap gap-1.5">
            {basketsForType(type).slice(0, 6).map((b) => (
              <span key={b.key} className="chip">
                {b.emoji} {b.name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
