"use client";

import { useOptimistic, useState, useTransition } from "react";
import type { SectionWithTasks, TaskRow } from "@/lib/types";
import {
  addSectionAction,
  addTaskAction,
  deleteSectionAction,
  deleteTaskAction,
  renameSectionAction,
  updateTaskAction,
} from "@/app/actions";
import { fmtDate, money } from "@/lib/format";
import { daysUntil } from "@/lib/suggest";
import { Bar, DeleteButton, Empty, btnGhost, btnPrimary } from "./ui";

const ICONS = ["📌", "🍽️", "🎈", "🎁", "🧭", "⏱️", "📸", "💸", "🎲", "💌", "🔥", "🧸", "🪔", "🥂", "🎓", "🧺"];

export default function PlanBoard({
  eventId,
  eventDate,
  sections,
}: {
  eventId: string;
  eventDate: string | null;
  sections: SectionWithTasks[];
}) {
  const [view, setView] = useState<"time" | "section">("time");
  const [hideDone, setHideDone] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newIcon, setNewIcon] = useState("📌");
  const [, start] = useTransition();

  const all = sections.flatMap((s) => s.tasks);
  const open = all.filter((t) => !t.done);
  const overdue = open.filter((t) => t.due_date && (daysUntil(t.due_date) ?? 0) < 0);

  if (sections.length === 0) {
    return (
      <Empty
        icon="📋"
        title="This plan is empty"
        hint="Add your first section below to start laying out what needs doing."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
          <span>
            <strong className="text-ink">{open.length}</strong> left of {all.length}
          </span>
          {overdue.length > 0 && (
            <span className="rounded-full border border-accent/25 bg-accent/10 px-2.5 py-0.5 text-[11px] font-medium text-accent">
              {overdue.length} overdue
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex gap-1 rounded-full border border-line bg-raised p-1">
            {(["time", "section"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`rounded-full px-3 py-1 text-[12px] font-medium transition ${
                  view === v ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
                }`}
              >
                {v === "time" ? "By when" : "By part"}
              </button>
            ))}
          </div>
          <button onClick={() => setHideDone((v) => !v)} className={btnGhost}>
            {hideDone ? "Show done" : "Hide done"}
          </button>
          <button onClick={() => setAdding((v) => !v)} className={btnPrimary}>
            + Section
          </button>
        </div>
      </div>

      {adding && (
        <div className="card flex flex-wrap items-end gap-3 p-4 rise">
          <div className="min-w-[200px] flex-1">
            <label className="mb-1.5 block eyebrow">
              New section
            </label>
            <input
              autoFocus
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createSection()}
              placeholder="Music, Rentals, Kids' corner…"
              className="field"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {ICONS.map((i) => (
              <button
                key={i}
                onClick={() => setNewIcon(i)}
                className={`h-8 w-8 rounded-lg text-base transition ${
                  newIcon === i ? "bg-amber/12 ring-1 ring-amber/45" : "hover:bg-raised"
                }`}
              >
                {i}
              </button>
            ))}
          </div>
          <button onClick={createSection} disabled={!newTitle.trim()} className={btnPrimary}>
            Add
          </button>
        </div>
      )}

      {view === "section" ? (
        sections.map((s) => (
          <SectionCard key={s.id} eventId={eventId} eventDate={eventDate} section={s} hideDone={hideDone} />
        ))
      ) : (
        <TimeView sections={sections} eventId={eventId} hideDone={hideDone} />
      )}
    </div>
  );

  function createSection() {
    if (!newTitle.trim()) return;
    const title = newTitle.trim();
    setNewTitle("");
    setAdding(false);
    start(() => addSectionAction(eventId, title, newIcon));
  }
}

function SectionCard({
  eventId,
  eventDate,
  section,
  hideDone,
}: {
  eventId: string;
  eventDate: string | null;
  section: SectionWithTasks;
  hideDone: boolean;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState("");
  const [, start] = useTransition();

  const done = section.tasks.filter((t) => t.done).length;
  const shown = hideDone ? section.tasks.filter((t) => !t.done) : section.tasks;
  const allDone = section.tasks.length > 0 && done === section.tasks.length;

  return (
    <div className="card group/section overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3.5">
        <button onClick={() => setCollapsed((v) => !v)} className="text-lg leading-none">
          {section.icon}
        </button>
        {renaming ? (
          <input
            autoFocus
            defaultValue={section.title}
            onBlur={(e) => {
              setRenaming(false);
              if (e.target.value.trim() && e.target.value !== section.title)
                start(() => renameSectionAction(eventId, section.id, e.target.value.trim()));
            }}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            className="field max-w-xs"
          />
        ) : (
          <button
            onClick={() => setCollapsed((v) => !v)}
            className={`flex-1 text-left font-semibold ${allDone ? "text-faint line-through" : ""}`}
          >
            {section.title}
          </button>
        )}
        <span className="shrink-0 text-[11.5px] tabular-nums text-faint">
          {done}/{section.tasks.length}
        </span>
        <div className="w-14 shrink-0">
          <Bar pct={section.tasks.length ? done / section.tasks.length : 0} />
        </div>
        <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover/section:opacity-100">
          <button
            onClick={() => setRenaming(true)}
            className="rounded-full px-2.5 py-1 text-[11px] text-faint transition hover:bg-raised hover:text-ink"
          >
            Rename
          </button>
          <DeleteButton onConfirm={() => start(() => deleteSectionAction(eventId, section.id))} />
        </div>
        <button
          onClick={() => setCollapsed((v) => !v)}
          className="shrink-0 rounded-full px-2 py-1 text-[13px] leading-none text-faint transition hover:bg-raised hover:text-ink"
          aria-label={collapsed ? "Expand section" : "Collapse section"}
        >
          {collapsed ? "▾" : "▴"}
        </button>
      </div>

      {!collapsed && (
        <div className="border-t border-line-soft">
          {shown.length === 0 && (
            <p className="px-4 py-3 text-[13px] text-faint">
              {section.tasks.length === 0 ? "Nothing here yet." : "All done in this section."}
            </p>
          )}
          {shown.map((t) => (
            <Task key={t.id} eventId={eventId} task={t} />
          ))}
          <div className="flex items-center gap-2 border-t border-line-soft/70 px-4 py-2.5">
            <span className="text-faint">+</span>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && draft.trim()) {
                  const title = draft.trim();
                  setDraft("");
                  start(() =>
                    addTaskAction(eventId, section.id, {
                      title,
                      due_date: eventDate,
                    }),
                  );
                }
              }}
              placeholder={`Add to ${section.title}…`}
              className="flex-1 bg-transparent py-1 text-[13px] outline-none placeholder:text-faint"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function Task({ eventId, task, context }: { eventId: string; task: TaskRow; context?: string }) {
  // Optimistic so ticking a box feels instant; it resyncs when the action settles.
  const [done, setDone] = useOptimistic(!!task.done);
  const [expanded, setExpanded] = useState(false);
  const [, start] = useTransition();

  const overdueDays = task.due_date && !done ? daysUntil(task.due_date) : null;
  const isOverdue = overdueDays !== null && overdueDays < 0;
  const isSoon = overdueDays !== null && overdueDays >= 0 && overdueDays <= 3;

  const patch = (p: Partial<TaskRow>) => start(() => updateTaskAction(eventId, task.id, p));

  return (
    <div className="group border-t border-line-soft/70 transition-colors first:border-t-0 hover:bg-raised/40">
      <div className="flex items-start gap-3 px-4 py-2.5">
        <button
          onClick={() =>
            start(async () => {
              setDone(!done);
              await updateTaskAction(eventId, task.id, { done: done ? 0 : 1 });
            })
          }
          className={`mt-0.5 grid h-4.5 w-4.5 shrink-0 place-items-center rounded-[5px] border text-[10px] transition ${
            done ? "border-mint bg-mint text-white" : "border-line bg-surface hover:border-mint"
          }`}
          style={{ height: "18px", width: "18px" }}
          aria-label={done ? "Mark not done" : "Mark done"}
        >
          {done ? "✓" : ""}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <button
              onClick={() => setExpanded((v) => !v)}
              className={`text-left text-[13.5px] leading-snug ${done ? "text-faint line-through" : ""}`}
            >
              {task.title}
            </button>
            {task.priority === "high" && !done && (
              <span className="rounded-full border border-accent/25 bg-accent/10 px-1.5 py-px text-[10px] font-medium text-accent">key</span>
            )}
            {task.source === "suggestion" && (
              <span className="rounded-full border border-line bg-raised px-1.5 py-px text-[10px] font-medium text-muted">
                idea
              </span>
            )}
            {context && <span className="chip">{context}</span>}
            {task.assignee && <span className="text-[11px] text-muted">@{task.assignee}</span>}
            {(task.cost_actual ?? task.cost_estimate) != null && (
              <span className="text-[11px] text-faint">{money(task.cost_actual ?? task.cost_estimate)}</span>
            )}
            {task.due_date && (
              <span
                className={`text-[11px] ${isOverdue ? "text-accent" : isSoon ? "text-amber" : "text-faint"}`}
                title={task.due_date}
              >
                {fmtDate(task.due_date)}
              </span>
            )}
          </div>
          {task.notes && !expanded && (
            <p className="mt-0.5 line-clamp-1 text-[12px] text-faint">{task.notes}</p>
          )}
        </div>

        <button
          onClick={() => setExpanded((v) => !v)}
          className="shrink-0 rounded-full px-2.5 py-1 text-[11px] text-faint opacity-0 transition group-hover:opacity-100 hover:bg-raised hover:text-ink"
        >
          {expanded ? "Close" : "Edit"}
        </button>
        <DeleteButton
          onConfirm={() => start(() => deleteTaskAction(eventId, task.id))}
          className="opacity-0 transition group-hover:opacity-100"
        />
      </div>

      {expanded && (
        <div className="space-y-3 inset-panel px-4 py-4 rise">
          <input
            defaultValue={task.title}
            onBlur={(e) => e.target.value.trim() && e.target.value !== task.title && patch({ title: e.target.value.trim() })}
            className="field font-medium"
          />
          <textarea
            defaultValue={task.notes ?? ""}
            onBlur={(e) => e.target.value !== (task.notes ?? "") && patch({ notes: e.target.value || null })}
            rows={2}
            placeholder="Notes, links, phone numbers…"
            className="field resize-y"
          />
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block eyebrow text-[10px]">Due</label>
              <input
                type="date"
                defaultValue={task.due_date ?? ""}
                onBlur={(e) => patch({ due_date: e.target.value || null })}
                className="field"
              />
            </div>
            <div>
              <label className="mb-1 block eyebrow text-[10px]">
                Est. cost
              </label>
              <input
                type="number"
                min={0}
                defaultValue={task.cost_estimate ?? ""}
                onBlur={(e) => patch({ cost_estimate: e.target.value ? Number(e.target.value) : null })}
                className="field"
              />
            </div>
            <div>
              <label className="mb-1 block eyebrow text-[10px]">
                Actual spent
              </label>
              <input
                type="number"
                min={0}
                defaultValue={task.cost_actual ?? ""}
                onBlur={(e) => patch({ cost_actual: e.target.value ? Number(e.target.value) : null })}
                className="field"
              />
            </div>
            <div>
              <label className="mb-1 block eyebrow text-[10px]">Who</label>
              <input
                defaultValue={task.assignee ?? ""}
                onBlur={(e) => patch({ assignee: e.target.value || null })}
                placeholder="Me"
                className="field"
              />
            </div>
          </div>
          <div className="flex gap-2">
            {(["low", "normal", "high"] as const).map((p) => (
              <button
                key={p}
                onClick={() => patch({ priority: p })}
                className={`rounded-full px-3 py-1 text-[11px] font-medium capitalize transition ${
                  task.priority === p ? "bg-ink text-bg shadow-sm" : "border border-line bg-surface text-muted hover:text-ink"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const BUCKETS = [
  { key: "overdue", label: "Overdue", hint: "past their date", test: (d: number | null) => d !== null && d < 0 },
  { key: "today", label: "Today", hint: "", test: (d: number | null) => d === 0 },
  { key: "week", label: "This week", hint: "next 7 days", test: (d: number | null) => d !== null && d > 0 && d <= 7 },
  { key: "soon", label: "Next few weeks", hint: "", test: (d: number | null) => d !== null && d > 7 && d <= 30 },
  { key: "later", label: "Later", hint: "", test: (d: number | null) => d !== null && d > 30 },
  { key: "someday", label: "No date", hint: "unscheduled", test: (d: number | null) => d === null },
] as const;

/** Tasks grouped by when they're due — closer to how people actually plan. */
function TimeView({
  sections,
  eventId,
  hideDone,
}: {
  sections: SectionWithTasks[];
  eventId: string;
  hideDone: boolean;
}) {
  const rows = sections.flatMap((s) =>
    s.tasks.map((t) => ({ task: t, section: s.title, d: t.due_date ? daysUntil(t.due_date) : null })),
  );
  const visible = hideDone ? rows.filter((r) => !r.task.done) : rows;

  return (
    <div className="space-y-3">
      {BUCKETS.map((b) => {
        const items = visible
          .filter((r) => !r.task.done && b.test(r.d))
          .sort((a, b2) => (a.d ?? 1e9) - (b2.d ?? 1e9));
        if (items.length === 0) return null;
        return (
          <div key={b.key} className="card overflow-hidden">
            <div className="flex items-baseline gap-2 border-b border-line-soft bg-raised/50 px-4 py-2.5">
              <span className={`text-[13px] font-semibold ${b.key === "overdue" ? "text-accent" : ""}`}>
                {b.label}
              </span>
              {b.hint && <span className="text-[11.5px] text-faint">{b.hint}</span>}
              <span className="ml-auto text-[11.5px] tabular-nums text-faint">{items.length}</span>
            </div>
            {items.map((r) => (
              <Task key={r.task.id} eventId={eventId} task={r.task} context={r.section} />
            ))}
          </div>
        );
      })}

      {!hideDone && visible.some((r) => r.task.done) && (
        <details className="card overflow-hidden">
          <summary className="cursor-pointer list-none px-4 py-2.5 text-[13px] font-semibold text-muted transition hover:bg-raised">
            Done · {visible.filter((r) => r.task.done).length}
          </summary>
          <div className="border-t border-line-soft">
            {visible
              .filter((r) => r.task.done)
              .map((r) => (
                <Task key={r.task.id} eventId={eventId} task={r.task} context={r.section} />
              ))}
          </div>
        </details>
      )}

      {visible.filter((r) => !r.task.done).length === 0 && (
        <p className="card px-4 py-10 text-center text-[13px] text-muted">
          Nothing outstanding. Everything in this plan is done.
        </p>
      )}
    </div>
  );
}
