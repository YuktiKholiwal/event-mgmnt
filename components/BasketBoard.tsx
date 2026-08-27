"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import type { BasketItemRow, BasketRow, BasketWithItems, GuestRow } from "@/lib/types";
import type { BasketTemplate } from "@/lib/baskets";
import {
  addBasketAction,
  addBasketFromTemplateAction,
  addBasketItemAction,
  deleteBasketAction,
  deleteBasketItemAction,
  updateBasketAction,
  updateBasketItemAction,
} from "@/app/actions";
import { money } from "@/lib/format";
import { Bar, DeleteButton, btnGhost, btnPrimary } from "./ui";

const STATUSES = [
  { id: "planning", label: "Planning", cls: "border-line bg-raised text-ink" },
  { id: "shopping", label: "Shopping", cls: "border-amber/30 bg-amber/10 text-amber" },
  { id: "assembled", label: "Assembled", cls: "border-ink/25 bg-ink/8 text-ink" },
  { id: "delivered", label: "Delivered", cls: "border-mint/30 bg-mint/10 text-mint" },
] as const;

export default function BasketBoard({
  eventId,
  baskets,
  presets,
  guests,
}: {
  eventId: string;
  baskets: BasketWithItems[];
  presets: BasketTemplate[];
  guests: GuestRow[];
}) {
  const [showPresets, setShowPresets] = useState(baskets.length === 0);
  const [custom, setCustom] = useState("");
  const [, start] = useTransition();

  const planned = baskets.reduce(
    (n, b) => n + b.items.reduce((m, i) => m + (i.price ?? 0) * i.qty, 0),
    0,
  );
  const bought = baskets.reduce(
    (n, b) => n + b.items.filter((i) => i.purchased).reduce((m, i) => m + (i.price ?? 0) * i.qty, 0),
    0,
  );
  const totalItems = baskets.reduce((n, b) => n + b.items.length, 0);
  const boughtItems = baskets.reduce((n, b) => n + b.items.filter((i) => i.purchased).length, 0);

  return (
    <div className="space-y-5">
      {baskets.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Baskets" value={String(baskets.length)} hint={`${totalItems} items total`} />
          <Stat label="Bought" value={`${boughtItems}/${totalItems}`} hint="items ticked off" />
          <Stat label="Planned spend" value={money(planned)} hint="if you buy everything" />
          <Stat label="Spent so far" value={money(bought)} hint="on purchased items" />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setShowPresets((v) => !v)} className={btnPrimary}>
          {showPresets ? "Hide ready-made baskets" : "Start from a ready-made basket"}
        </button>
        <input
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && custom.trim()) {
              const n = custom.trim();
              setCustom("");
              start(() => addBasketAction(eventId, n));
            }
          }}
          placeholder="…or name your own basket and press enter"
          className="field max-w-xs"
        />
      </div>

      {showPresets && (
        <div className="rise">
          <p className="mb-3 eyebrow">
            Built for this event · click to add with all its items
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {presets.map((p) => (
              <button
                key={p.key}
                onClick={() => start(() => addBasketFromTemplateAction(eventId, p.key))}
                className="card-link group p-5 text-left"
              >
                <div className="flex items-center gap-2">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-raised text-lg">{p.emoji}</span>
                  <span className="font-medium transition-colors group-hover:text-accent">{p.name}</span>
                </div>
                <p className="mt-3 text-[13px] leading-relaxed text-muted">{p.blurb}</p>
                <p className="mt-2 text-[11px] text-faint">
                  {p.items.length} items · about {money(p.budget)}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {baskets.length === 0 && !showPresets && (
        <div className="card px-6 py-16 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-raised text-2xl">🎁</div>
          <p className="mt-4 display-sm text-lg">No baskets yet</p>
          <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-muted">
            Build a gift basket from a ready-made list, or start one from scratch and add whatever you like.
          </p>
        </div>
      )}

      <div className="space-y-4">
        {baskets.map((b) => (
          <Basket key={b.id} eventId={eventId} basket={b} presets={presets} guests={guests} />
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="card px-4 py-4">
      <div className="display text-2xl">{value}</div>
      <div className="mt-2 text-[13px] font-medium">{label}</div>
      <div className="mt-0.5 text-[11.5px] text-faint">{hint}</div>
    </div>
  );
}

function Basket({
  eventId,
  basket,
  presets,
  guests,
}: {
  eventId: string;
  basket: BasketWithItems;
  presets: BasketTemplate[];
  guests: GuestRow[];
}) {
  const [draft, setDraft] = useState("");
  const [price, setPrice] = useState("");
  const [showIdeas, setShowIdeas] = useState(false);
  const [editing, setEditing] = useState(false);
  const [, start] = useTransition();

  const total = basket.items.reduce((n, i) => n + (i.price ?? 0) * i.qty, 0);
  const bought = basket.items.filter((i) => i.purchased).length;
  const overBudget = basket.budget != null && total > basket.budget;

  const ideas = useMemo(() => {
    const have = new Set(basket.items.map((i) => i.name.toLowerCase()));
    const pool = presets.flatMap((p) => p.items);
    const seen = new Set<string>();
    return pool
      .filter((i) => {
        const k = i.name.toLowerCase();
        if (have.has(k) || seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .slice(0, 10);
  }, [basket.items, presets]);

  const patch = (p: Partial<BasketRow>) => start(() => updateBasketAction(eventId, basket.id, p));

  function addItem(name: string, itemPrice?: number | null) {
    if (!name.trim()) return;
    start(() => addBasketItemAction(eventId, basket.id, { name: name.trim(), price: itemPrice ?? null }));
  }

  return (
    <div className="card group/basket overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-raised text-base">🎁</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-medium">{basket.name}</span>
            {basket.recipient && <span className="text-[12px] text-muted">for {basket.recipient}</span>}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[11px] text-faint">
            <span>
              {bought}/{basket.items.length} bought
            </span>
            <span className={overBudget ? "text-accent" : ""}>
              {money(total)}
              {basket.budget != null ? ` of ${money(basket.budget)}` : ""}
            </span>
          </div>
        </div>
        <div className="flex gap-1">
          {STATUSES.map((s) => (
            <button
              key={s.id}
              onClick={() => patch({ status: s.id })}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                basket.status === s.id ? s.cls : "border-transparent text-faint hover:bg-raised hover:text-ink"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover/basket:opacity-100 focus-within:opacity-100">
          <button
            onClick={() => setEditing((v) => !v)}
            className="rounded-full px-2.5 py-1 text-[11px] text-faint transition hover:bg-raised hover:text-ink"
          >
            {editing ? "Close" : "Edit"}
          </button>
          <DeleteButton onConfirm={() => start(() => deleteBasketAction(eventId, basket.id))} />
        </div>
      </div>

      <div className="px-4 pb-2">
        <Bar pct={basket.items.length ? bought / basket.items.length : 0} tone={overBudget ? "amber" : "mint"} />
      </div>

      {editing && (
        <div className="grid gap-3 border-t border-line-soft inset-panel px-4 py-4 sm:grid-cols-3 rise">
          <div>
            <label className="mb-1 block eyebrow text-[10px]">Name</label>
            <input
              defaultValue={basket.name}
              onBlur={(e) => e.target.value.trim() && patch({ name: e.target.value.trim() })}
              className="field"
            />
          </div>
          <div>
            <label className="mb-1 block eyebrow text-[10px]">
              Who it&rsquo;s for
            </label>
            <input
              defaultValue={basket.recipient ?? ""}
              list={`guests-${basket.id}`}
              onBlur={(e) => patch({ recipient: e.target.value || null })}
              placeholder="Name"
              className="field"
            />
            <datalist id={`guests-${basket.id}`}>
              {guests.map((g) => (
                <option key={g.id} value={g.name} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="mb-1 block eyebrow text-[10px]">Budget</label>
            <input
              type="number"
              min={0}
              defaultValue={basket.budget ?? ""}
              onBlur={(e) => patch({ budget: e.target.value ? Number(e.target.value) : null })}
              className="field"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="mb-1 block eyebrow text-[10px]">Notes</label>
            <textarea
              defaultValue={basket.notes ?? ""}
              onBlur={(e) => patch({ notes: e.target.value || null })}
              rows={2}
              placeholder="Wrapping ideas, where to buy, when to deliver…"
              className="field resize-y"
            />
          </div>
        </div>
      )}

      <div className="border-t border-line-soft">
        {basket.items.map((i) => (
          <Item key={i.id} eventId={eventId} item={i} />
        ))}

        <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">
          <span className="text-faint">+</span>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && draft.trim()) {
                addItem(draft, price ? Number(price) : null);
                setDraft("");
                setPrice("");
              }
            }}
            placeholder="Add an item…"
            className="min-w-[160px] flex-1 bg-transparent py-1 text-[13px] outline-none placeholder:text-faint"
          />
          <div className="flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 text-[13px]">
            <span className="text-faint">$</span>
            <input
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && draft.trim()) {
                  addItem(draft, price ? Number(price) : null);
                  setDraft("");
                  setPrice("");
                }
              }}
              type="number"
              min={0}
              placeholder="0"
              className="w-14 bg-transparent outline-none placeholder:text-faint"
            />
          </div>
          <button onClick={() => setShowIdeas((v) => !v)} className={btnGhost}>
            {showIdeas ? "Hide ideas" : "Suggest items"}
          </button>
        </div>

        {showIdeas && (
          <div className="border-t border-line-soft inset-panel px-4 py-3 rise">
            <p className="mb-2 eyebrow">
              Things that go well in this kind of basket
            </p>
            <div className="flex flex-wrap gap-1.5">
              {ideas.map((i) => (
                <button
                  key={i.name}
                  onClick={() => addItem(i.name, i.price ?? null)}
                  className="rounded-full border border-line bg-surface px-3 py-1.5 text-[12px] text-muted shadow-sm transition hover:border-amber/45 hover:text-ink active:scale-[0.98]"
                >
                  + {i.name}
                  {i.price ? <span className="ml-1 text-faint">{money(i.price)}</span> : null}
                </button>
              ))}
              {ideas.length === 0 && <span className="text-[12px] text-faint">You&rsquo;ve got them all already.</span>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Item({ eventId, item }: { eventId: string; item: BasketItemRow }) {
  const [open, setOpen] = useState(false);
  const [purchased, setPurchased] = useOptimistic(!!item.purchased);
  const [, start] = useTransition();
  const patch = (p: Partial<BasketItemRow>) => start(() => updateBasketItemAction(eventId, item.id, p));

  return (
    <div className="group border-t border-line-soft/70 transition-colors first:border-t-0 hover:bg-raised/40">
      <div className="flex items-center gap-3 px-4 py-2">
        <button
          onClick={() =>
            start(async () => {
              setPurchased(!purchased);
              await updateBasketItemAction(eventId, item.id, { purchased: purchased ? 0 : 1 });
            })
          }
          className={`grid shrink-0 place-items-center rounded-[5px] border text-[10px] transition ${
            purchased ? "border-mint bg-mint text-white" : "border-line bg-surface hover:border-mint"
          }`}
          style={{ height: "18px", width: "18px" }}
          aria-label={purchased ? "Mark not bought" : "Mark bought"}
        >
          {purchased ? "✓" : ""}
        </button>
        <button
          onClick={() => setOpen((v) => !v)}
          className={`min-w-0 flex-1 text-left text-[13px] ${purchased ? "text-faint line-through" : ""}`}
        >
          {item.name}
          {item.qty > 1 && <span className="ml-1.5 text-[11px] text-faint">×{item.qty}</span>}
          {item.source && <span className="ml-2 text-[11px] text-faint">{item.source}</span>}
        </button>
        {item.notes && !open && <span className="hidden text-[11px] text-faint sm:block">{item.notes}</span>}
        <span className="text-[12px] text-muted">{item.price != null ? money(item.price * item.qty) : "—"}</span>
        <DeleteButton
          onConfirm={() => start(() => deleteBasketItemAction(eventId, item.id))}
          className="opacity-0 transition group-hover:opacity-100"
        />
      </div>

      {open && (
        <div className="grid gap-3 inset-panel px-4 py-3 sm:grid-cols-4 rise">
          <div className="sm:col-span-2">
            <label className="mb-1 block eyebrow text-[10px]">Item</label>
            <input
              defaultValue={item.name}
              onBlur={(e) => e.target.value.trim() && patch({ name: e.target.value.trim() })}
              className="field"
            />
          </div>
          <div>
            <label className="mb-1 block eyebrow text-[10px]">Qty</label>
            <input
              type="number"
              min={1}
              defaultValue={item.qty}
              onBlur={(e) => patch({ qty: Math.max(1, Number(e.target.value) || 1) })}
              className="field"
            />
          </div>
          <div>
            <label className="mb-1 block eyebrow text-[10px]">
              Price each
            </label>
            <input
              type="number"
              min={0}
              defaultValue={item.price ?? ""}
              onBlur={(e) => patch({ price: e.target.value ? Number(e.target.value) : null })}
              className="field"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block eyebrow text-[10px]">
              Where to buy
            </label>
            <input
              defaultValue={item.source ?? ""}
              onBlur={(e) => patch({ source: e.target.value || null })}
              placeholder="Shop, website, aisle…"
              className="field"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block eyebrow text-[10px]">Note</label>
            <input
              defaultValue={item.notes ?? ""}
              onBlur={(e) => patch({ notes: e.target.value || null })}
              className="field"
            />
          </div>
        </div>
      )}
    </div>
  );
}
