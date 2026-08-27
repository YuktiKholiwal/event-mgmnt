"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import type { ShopItem } from "@/lib/queries";
import { addShoppingItemAction, setShopPriceAction, toggleShopItemAction } from "@/app/actions";
import { money } from "@/lib/format";
import { Bar, Empty, btnGhost, btnPrimary } from "./ui";

export default function ShoppingList({ eventId, items }: { eventId: string; items: ShopItem[] }) {
  const [draft, setDraft] = useState("");
  const [price, setPrice] = useState("");
  const [hideBought, setHideBought] = useState(false);
  const [copied, setCopied] = useState(false);
  const [, start] = useTransition();

  const bought = items.filter((i) => i.bought);
  const remaining = items.filter((i) => !i.bought);
  const total = items.reduce((n, i) => n + (i.price ?? 0) * i.qty, 0);
  const spent = bought.reduce((n, i) => n + (i.price ?? 0) * i.qty, 0);
  const left = total - spent;
  const unpriced = items.filter((i) => i.price == null).length;

  const groups = useMemo(() => {
    const shown = hideBought ? remaining : items;
    const map = new Map<string, { icon: string; items: ShopItem[] }>();
    for (const i of shown) {
      if (!map.has(i.group)) map.set(i.group, { icon: i.groupIcon, items: [] });
      map.get(i.group)!.items.push(i);
    }
    return [...map.entries()];
  }, [items, remaining, hideBought]);

  function add() {
    const n = draft.trim();
    if (!n) return;
    const p = price ? Number(price) : null;
    setDraft("");
    setPrice("");
    start(() => addShoppingItemAction(eventId, n, p));
  }

  async function copyList() {
    const text = groups
      .map(([name, g]) => {
        const lines = g.items
          .filter((i) => !i.bought)
          .map((i) => `  - ${i.name}${i.qty > 1 ? ` x${i.qty}` : ""}${i.price != null ? `  ${money(i.price * i.qty)}` : ""}`);
        return lines.length ? `${name}\n${lines.join("\n")}` : "";
      })
      .filter(Boolean)
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(text || "Nothing left to buy.");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Still to buy" value={String(remaining.length)} hint={`of ${items.length} items`} />
        <Tile label="Left to spend" value={money(left)} hint="on what's unticked" tone="text-accent" />
        <Tile label="Already spent" value={money(spent)} hint={`${bought.length} ticked off`} tone="text-mint" />
        <Tile label="Full list" value={money(total)} hint={unpriced ? `${unpriced} unpriced` : "everything priced"} />
      </div>

      {items.length > 0 && (
        <div className="card p-4">
          <div className="mb-3 flex items-baseline justify-between text-[13px]">
            <span className="font-medium">
              {bought.length} of {items.length} bought
            </span>
            <span className="text-faint">{Math.round((bought.length / items.length) * 100)}%</span>
          </div>
          <Bar pct={bought.length / items.length} />
        </div>
      )}

      <div className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            placeholder="Add something to buy — ice, napkins, a lighter…"
            className="field min-w-[200px] flex-1"
          />
          <div className="flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-2 text-[13px]">
            <span className="text-faint">$</span>
            <input
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && add()}
              type="number"
              min={0}
              placeholder="0"
              className="w-14 bg-transparent outline-none placeholder:text-faint"
              aria-label="Price"
            />
          </div>
          <button onClick={add} disabled={!draft.trim()} className={btnPrimary}>
            Add
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <Empty
          icon="🛒"
          title="Nothing to buy yet"
          hint="Add items above, or put prices on your plan tasks and build a gift basket — everything with a cost lands here automatically."
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setHideBought((v) => !v)} className={btnGhost}>
              {hideBought ? "Show bought" : "Hide bought"}
            </button>
            <button onClick={copyList} className={btnGhost}>
              {copied ? "Copied ✓" : "Copy list"}
            </button>
            <span className="ml-auto text-[12px] text-faint">
              Ticking here also ticks the task or basket item it came from.
            </span>
          </div>

          <div className="space-y-3">
            {groups.map(([name, g]) => {
              const groupTotal = g.items.reduce((n, i) => n + (i.price ?? 0) * i.qty, 0);
              return (
                <div key={name} className="card overflow-hidden">
                  <div className="flex items-center gap-2.5 border-b border-line-soft bg-raised/50 px-4 py-2.5">
                    <span>{g.icon}</span>
                    <span className="flex-1 text-[13px] font-semibold">{name}</span>
                    <span className="text-[12px] tabular-nums text-muted">{money(groupTotal)}</span>
                  </div>
                  {g.items.map((i) => (
                    <Row key={i.key} eventId={eventId} item={i} />
                  ))}
                </div>
              );
            })}
            {groups.length === 0 && (
              <p className="card px-4 py-8 text-center text-[13px] text-faint">Everything is bought. Go enjoy it.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Tile({ label, value, hint, tone = "text-ink" }: { label: string; value: string; hint: string; tone?: string }) {
  return (
    <div className="card px-4 py-4">
      <div className={`display text-2xl ${tone}`}>{value}</div>
      <div className="mt-2 text-[13px] font-medium">{label}</div>
      <div className="mt-0.5 text-[11.5px] text-faint">{hint}</div>
    </div>
  );
}

function Row({ eventId, item }: { eventId: string; item: ShopItem }) {
  const [bought, setBought] = useOptimistic(item.bought);
  const [, start] = useTransition();

  return (
    <div className="group flex items-center gap-3 border-t border-line-soft/70 px-4 py-2.5 transition-colors first:border-t-0 hover:bg-raised/40">
      <button
        onClick={() =>
          start(async () => {
            setBought(!bought);
            await toggleShopItemAction(eventId, item.kind, item.id, !bought);
          })
        }
        className={`grid shrink-0 place-items-center rounded-[5px] border text-[10px] transition ${
          bought ? "border-mint bg-mint text-white" : "border-line bg-surface hover:border-mint"
        }`}
        style={{ height: "18px", width: "18px" }}
        aria-label={bought ? "Mark not bought" : "Mark bought"}
      >
        {bought ? "✓" : ""}
      </button>

      <div className="min-w-0 flex-1">
        <span className={`text-[13.5px] ${bought ? "text-faint line-through" : ""}`}>{item.name}</span>
        {item.qty > 1 && <span className="ml-1.5 text-[11px] text-faint">×{item.qty}</span>}
        {item.where && <span className="ml-2 text-[11px] text-faint">{item.where}</span>}
        {item.note && <p className="line-clamp-1 text-[11.5px] text-faint">{item.note}</p>}
      </div>

      {item.price == null ? (
        <PriceInput eventId={eventId} item={item} />
      ) : (
        <span className="shrink-0 text-[12.5px] tabular-nums text-muted">{money(item.price * item.qty)}</span>
      )}
    </div>
  );
}

/** Unpriced rows offer the input inline, so the budget fills in as you shop. */
function PriceInput({ eventId, item }: { eventId: string; item: ShopItem }) {
  const [, start] = useTransition();
  return (
    <input
      type="number"
      min={0}
      placeholder="$ —"
      onBlur={(e) => {
        const v = e.target.value ? Number(e.target.value) : null;
        if (v != null) start(() => setShopPriceAction(eventId, item.kind, item.id, v));
      }}
      className="w-20 shrink-0 rounded-md border border-transparent bg-transparent px-2 py-1 text-right text-[12.5px] text-muted outline-none transition hover:border-line focus:border-accent focus:bg-surface"
      aria-label={`Price for ${item.name}`}
    />
  );
}
