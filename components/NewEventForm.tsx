"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { CATEGORIES, EVENT_TEMPLATES, suggestedSections, templateFor } from "@/lib/templates";
import { createEventAction } from "@/app/actions";
import { btnGhost } from "./ui";

export default function NewEventForm({ initialType }: { initialType: string | null }) {
  const [type, setType] = useState<string | null>(initialType);
  const [query, setQuery] = useState("");
  const [pending, start] = useTransition();

  const initialTpl = initialType ? templateFor(initialType) : null;
  const [title, setTitle] = useState(initialTpl?.label ?? "");
  const [date, setDate] = useState("");
  const [chosen, setChosen] = useState<string[]>(initialTpl ? suggestedSections(initialTpl) : []);
  const [showMore, setShowMore] = useState(false);
  const [peek, setPeek] = useState<string | null>(null);

  const [time, setTime] = useState("");
  const [location, setLocation] = useState("");
  const [guests, setGuests] = useState(initialTpl ? String(initialTpl.defaultGuests) : "");
  const [budget, setBudget] = useState("");
  const [theme, setTheme] = useState("");

  const tpl = type ? templateFor(type) : null;
  const picked = useMemo(
    () => (tpl ? tpl.sections.filter((s) => chosen.includes(s.title)) : []),
    [tpl, chosen],
  );
  const taskCount = picked.reduce((n, s) => n + s.tasks.length, 0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return EVENT_TEMPLATES;
    return EVENT_TEMPLATES.filter(
      (t) =>
        t.label.toLowerCase().includes(q) ||
        t.blurb.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q),
    );
  }, [query]);

  function choose(key: string) {
    const t = templateFor(key);
    setType(key);
    setChosen(suggestedSections(t));
    if (!title.trim()) setTitle(t.label);
    if (!guests) setGuests(String(t.defaultGuests));
  }

  function toggle(sectionTitle: string) {
    setChosen((c) => (c.includes(sectionTitle) ? c.filter((x) => x !== sectionTitle) : [...c, sectionTitle]));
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
        sections: chosen,
      }),
    );
  }

  /* ---------- step 1: what kind of thing is this? ---------- */
  if (!type) {
    return (
      <div className="rise">
        <Link href="/" className="text-[13px] text-faint transition hover:text-ink">
          ← Back
        </Link>
        <h1 className="display mt-5 text-[2.5rem] sm:text-5xl">What are you planning?</h1>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">
          Pick the closest match. You&rsquo;ll choose what goes in the plan on the next screen.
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
                <p className="eyebrow mb-3.5">{cat}</p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((t) => (
                    <button key={t.key} onClick={() => choose(t.key)} className="card-link group p-5 text-left">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-raised text-lg">{t.emoji}</span>
                        <span className="font-medium transition-colors group-hover:text-accent">{t.label}</span>
                      </div>
                      <p className="mt-3 text-[13px] leading-relaxed text-muted">{t.blurb}</p>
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

  /* ---------- step 2: name it, then shape the plan ---------- */
  return (
    <div className="rise">
      <button onClick={() => setType(null)} className="text-[13px] text-faint transition hover:text-ink">
        ← Pick a different event
      </button>

      <div className="mt-5 flex items-center gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-raised text-3xl">{tpl!.emoji}</span>
        <div>
          <h1 className="display text-3xl">{tpl!.label}</h1>
          <p className="text-sm text-muted">{tpl!.blurb}</p>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        {/* the only two things we actually need */}
        <div>
          <div className="card space-y-4 p-6">
            <div>
              <label className="eyebrow mb-1.5 block">What&rsquo;s it called?</label>
              <input
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submit()}
                placeholder="Maya's 30th"
                className="field"
              />
            </div>
            <div>
              <label className="eyebrow mb-1.5 block">
                When <span className="normal-case tracking-normal text-faint">— you can add this later</span>
              </label>
              <div className="flex gap-2">
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field" />
                <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="field w-32" />
              </div>
              <p className="mt-1.5 text-[11.5px] text-faint">
                A date schedules every task in your plan automatically.
              </p>
            </div>

            <button
              onClick={() => setShowMore((v) => !v)}
              className="text-[12.5px] font-medium text-muted transition hover:text-ink"
            >
              {showMore ? "− Hide extra details" : "+ Where, guests, budget, theme"}
            </button>

            {showMore && (
              <div className="space-y-4 border-t border-line-soft pt-4 rise">
                <div>
                  <label className="eyebrow mb-1.5 block">Where</label>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Home, the backyard, Ravi's place…"
                    className="field"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="eyebrow mb-1.5 block">Guests</label>
                    <input
                      type="number"
                      min={1}
                      value={guests}
                      onChange={(e) => setGuests(e.target.value)}
                      className="field"
                    />
                  </div>
                  <div>
                    <label className="eyebrow mb-1.5 block">Budget</label>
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
                  <label className="eyebrow mb-1.5 block">Theme</label>
                  <input
                    value={theme}
                    onChange={(e) => setTheme(e.target.value)}
                    placeholder="Garden party, black & gold, 90s…"
                    className="field"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            onClick={submit}
            disabled={pending || !title.trim() || picked.length === 0}
            className="mt-4 w-full rounded-lg bg-accent px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-accent-deep active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-line disabled:text-faint"
          >
            {pending
              ? "Building your plan…"
              : picked.length === 0
                ? "Pick at least one part"
                : `Create plan · ${taskCount} tasks`}
          </button>
          <p className="mt-2.5 text-center text-[11.5px] leading-relaxed text-faint">
            You can add, rename or delete any of it afterwards. Nothing here is locked in.
          </p>
        </div>

        {/* the plan, as something you assemble */}
        <div>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <p className="eyebrow">What should the plan cover?</p>
            <div className="flex gap-1.5">
              <button onClick={() => setChosen(tpl!.sections.map((s) => s.title))} className={btnGhost}>
                Everything
              </button>
              <button onClick={() => setChosen(suggestedSections(tpl!))} className={btnGhost}>
                Just the basics
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {tpl!.sections.map((s) => {
              const on = chosen.includes(s.title);
              return (
                <div
                  key={s.title}
                  className={`overflow-hidden rounded-xl border transition ${
                    on ? "border-accent/40 bg-surface" : "border-line bg-raised/40"
                  }`}
                >
                  <div className="flex items-center gap-3 px-4 py-3">
                    <button
                      onClick={() => toggle(s.title)}
                      className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[5px] border text-[10px] transition ${
                        on ? "border-accent bg-accent text-white" : "border-line bg-surface hover:border-accent"
                      }`}
                      aria-label={on ? `Remove ${s.title}` : `Add ${s.title}`}
                    >
                      {on ? "✓" : ""}
                    </button>
                    <button onClick={() => toggle(s.title)} className="flex flex-1 items-center gap-2.5 text-left">
                      <span className={on ? "" : "opacity-45"}>{s.icon}</span>
                      <span className={`text-[13.5px] font-medium ${on ? "" : "text-muted"}`}>{s.title}</span>
                    </button>
                    <span className="shrink-0 text-[11.5px] tabular-nums text-faint">{s.tasks.length}</span>
                    <button
                      onClick={() => setPeek(peek === s.title ? null : s.title)}
                      className="shrink-0 rounded-full px-2 py-1 text-[11px] text-faint transition hover:bg-raised hover:text-ink"
                    >
                      {peek === s.title ? "hide" : "peek"}
                    </button>
                  </div>
                  {peek === s.title && (
                    <ul className="border-t border-line-soft bg-raised/50 px-4 py-3 rise">
                      {s.tasks.map((t) => (
                        <li key={t.title} className="flex gap-2 py-0.5 text-[12px] leading-snug text-muted">
                          <span className="text-faint">·</span>
                          {t.title}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>

          <p className="mt-3 text-[12px] leading-relaxed text-faint">
            {picked.length} of {tpl!.sections.length} parts · {taskCount} tasks. Start small — you can switch any of
            these on later from the plan.
          </p>
        </div>
      </div>
    </div>
  );
}
