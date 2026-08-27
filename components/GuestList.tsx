"use client";

import { useMemo, useState, useTransition } from "react";
import type { GuestRow, RSVP } from "@/lib/types";
import { addGuestAction, addGuestsBulkAction, deleteGuestAction, updateGuestAction } from "@/app/actions";
import { DeleteButton, Empty, btnGhost, btnPrimary } from "./ui";

const RSVPS: { id: RSVP; label: string; cls: string }[] = [
  { id: "yes", label: "Coming", cls: "border-mint/30 bg-mint/10 text-mint" },
  { id: "maybe", label: "Maybe", cls: "border-amber/30 bg-amber/10 text-amber" },
  { id: "no", label: "Can't", cls: "border-accent/30 bg-accent/10 text-accent" },
  { id: "pending", label: "No reply", cls: "border-line bg-raised text-muted" },
];

export default function GuestList({
  eventId,
  guests,
  target,
}: {
  eventId: string;
  guests: GuestRow[];
  target: number | null;
}) {
  const [name, setName] = useState("");
  const [bulk, setBulk] = useState("");
  const [showBulk, setShowBulk] = useState(false);
  const [filter, setFilter] = useState<RSVP | "all">("all");
  const [query, setQuery] = useState("");
  const [, start] = useTransition();

  const counts = useMemo(() => {
    const c: Record<string, number> = { yes: 0, no: 0, maybe: 0, pending: 0 };
    for (const g of guests) c[g.rsvp] = (c[g.rsvp] ?? 0) + 1;
    return c;
  }, [guests]);

  const headcount = guests.filter((g) => g.rsvp === "yes").reduce((n, g) => n + g.party_size, 0);
  const maybeCount = guests.filter((g) => g.rsvp === "maybe").reduce((n, g) => n + g.party_size, 0);

  const shown = guests.filter((g) => {
    if (filter !== "all" && g.rsvp !== filter) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [g.name, g.email, g.guest_group, g.dietary, g.notes].some((v) => v?.toLowerCase().includes(q));
  });

  function add() {
    const v = name.trim();
    if (!v) return;
    setName("");
    start(() => addGuestAction(eventId, { name: v }));
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Coming" value={headcount} hint={`${counts.yes} said yes`} tone="text-mint" />
        <Stat label="Maybe" value={maybeCount} hint={`${counts.maybe} said maybe`} tone="text-amber" />
        <Stat
          label="No reply"
          value={counts.pending}
          hint={counts.pending === 1 ? "chase this one" : "chase these"}
          tone="text-muted"
        />
        <Stat
          label="Invited"
          value={guests.length}
          hint={target ? `target ${target}` : "no target set"}
          tone="text-ink"
        />
      </div>

      <div className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            placeholder="Add a guest and press enter…"
            className="field min-w-[200px] flex-1"
          />
          <button onClick={add} disabled={!name.trim()} className={btnPrimary}>
            Add
          </button>
          <button onClick={() => setShowBulk((v) => !v)} className={btnGhost}>
            Paste a list
          </button>
        </div>
        {showBulk && (
          <div className="mt-3 rise">
            <textarea
              value={bulk}
              onChange={(e) => setBulk(e.target.value)}
              rows={4}
              placeholder={"One per line or comma separated.\nPriya\nRavi ravi@mail.com\nSam, Dev, Aisha"}
              className="field resize-y"
            />
            <button
              onClick={() => {
                const raw = bulk;
                setBulk("");
                setShowBulk(false);
                start(() => addGuestsBulkAction(eventId, raw));
              }}
              disabled={!bulk.trim()}
              className={`${btnPrimary} mt-2`}
            >
              Add them all
            </button>
          </div>
        )}
      </div>

      {guests.length === 0 ? (
        <Empty
          icon="💌"
          title="No one on the list yet"
          hint="Add names above. Track who's replied, how many they're bringing, and what they can't eat."
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "yes", "maybe", "no", "pending"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1.5 text-[12px] font-medium transition ${
                  filter === f ? "bg-ink text-bg shadow-sm" : "border border-line bg-surface text-muted hover:text-ink"
                }`}
              >
                {f === "all" ? `All ${guests.length}` : `${RSVPS.find((r) => r.id === f)!.label} ${counts[f] ?? 0}`}
              </button>
            ))}
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search…"
              className="field ml-auto max-w-[180px]"
            />
          </div>

          <div className="card divide-y divide-line-soft overflow-hidden">
            {shown.map((g) => (
              <GuestRowItem key={g.id} eventId={eventId} guest={g} />
            ))}
            {shown.length === 0 && <p className="px-4 py-6 text-center text-[13px] text-faint">No matches.</p>}
          </div>
        </>
      )}
    </div>
  );
}

function Stat({ label, value, hint, tone }: { label: string; value: number; hint: string; tone: string }) {
  return (
    <div className="card px-4 py-4">
      <div className={`display text-3xl ${tone}`}>{value}</div>
      <div className="mt-2 text-[13px] font-medium">{label}</div>
      <div className="mt-0.5 text-[11.5px] text-faint">{hint}</div>
    </div>
  );
}

function GuestRowItem({ eventId, guest }: { eventId: string; guest: GuestRow }) {
  const [open, setOpen] = useState(false);
  const [, start] = useTransition();
  const patch = (p: Partial<GuestRow>) => start(() => updateGuestAction(eventId, guest.id, p));

  return (
    <div className="group">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 transition-colors group-hover:bg-raised/40">
        <button onClick={() => setOpen((v) => !v)} className="min-w-0 flex-1 text-left">
          <span className="text-[13.5px] font-medium">{guest.name}</span>
          {guest.party_size > 1 && <span className="ml-1.5 text-[11px] text-faint">+{guest.party_size - 1}</span>}
          {guest.guest_group && <span className="ml-2 text-[11px] text-faint">{guest.guest_group}</span>}
          {guest.dietary && (
            <span className="ml-2 rounded-full border border-amber/25 bg-amber/10 px-2 py-px text-[10px] font-medium text-amber">
              {guest.dietary}
            </span>
          )}
          {guest.responded_at && (
            <span
              className="ml-2 text-[10px] text-mint"
              title="Replied through your RSVP link"
            >
              ● replied
            </span>
          )}
        </button>
        <div className="flex gap-1">
          {RSVPS.map((r) => (
            <button
              key={r.id}
              onClick={() => patch({ rsvp: r.id })}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                guest.rsvp === r.id ? r.cls : "border-transparent text-faint hover:bg-raised hover:text-ink"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => setOpen((v) => !v)}
          className="shrink-0 rounded-full px-2.5 py-1 text-[11px] text-faint opacity-0 transition group-hover:opacity-100 hover:bg-raised hover:text-ink"
        >
          {open ? "Close" : "Details"}
        </button>
        <DeleteButton
          onConfirm={() => start(() => deleteGuestAction(eventId, guest.id))}
          className="opacity-0 transition group-hover:opacity-100"
        />
      </div>

      {open && (
        <div className="grid gap-3 inset-panel px-4 py-4 sm:grid-cols-3 rise">
          <F label="Name" v={guest.name} onSave={(v) => v.trim() && patch({ name: v.trim() })} />
          <F label="Email" v={guest.email ?? ""} onSave={(v) => patch({ email: v || null })} />
          <F label="Phone" v={guest.phone ?? ""} onSave={(v) => patch({ phone: v || null })} />
          <F
            label="Party size"
            type="number"
            v={String(guest.party_size)}
            onSave={(v) => patch({ party_size: Math.max(1, Number(v) || 1) })}
          />
          <F
            label="Group"
            v={guest.guest_group ?? ""}
            onSave={(v) => patch({ guest_group: v || null })}
            placeholder="Family, work, college…"
          />
          <F
            label="Dietary"
            v={guest.dietary ?? ""}
            onSave={(v) => patch({ dietary: v || null })}
            placeholder="Vegan, no nuts…"
          />
          <F
            label="Gift for them"
            v={guest.gift_note ?? ""}
            onSave={(v) => patch({ gift_note: v || null })}
            placeholder="What you're giving / gave"
          />
          <div className="sm:col-span-2">
            <F label="Notes" v={guest.notes ?? ""} onSave={(v) => patch({ notes: v || null })} />
          </div>
        </div>
      )}
    </div>
  );
}

function F({
  label,
  v,
  onSave,
  type = "text",
  placeholder,
}: {
  label: string;
  v: string;
  onSave: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-1 block eyebrow text-[10px]">{label}</label>
      <input
        type={type}
        defaultValue={v}
        placeholder={placeholder}
        onBlur={(e) => e.target.value !== v && onSave(e.target.value)}
        className="field"
      />
    </div>
  );
}
