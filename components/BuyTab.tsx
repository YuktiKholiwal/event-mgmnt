"use client";

import type { BasketWithItems, GuestRow } from "@/lib/types";
import type { ShopItem } from "@/lib/queries";
import type { BasketTemplate } from "@/lib/baskets";
import ShoppingList from "./ShoppingList";
import BasketBoard from "./BasketBoard";

/**
 * Shopping and gift baskets are the same activity — acquiring things — so they
 * live together. The run comes first because that's what you act on.
 */
export default function BuyTab({
  eventId,
  items,
  baskets,
  presets,
  guests,
}: {
  eventId: string;
  items: ShopItem[];
  baskets: BasketWithItems[];
  presets: BasketTemplate[];
  guests: GuestRow[];
}) {
  return (
    <div className="space-y-10">
      <section>
        <div className="mb-4">
          <h3 className="display-sm text-lg">Your shopping run</h3>
          <p className="mt-0.5 text-[13px] text-muted">
            Everything with a price on it, from your plan and your baskets, in one list.
          </p>
        </div>
        <ShoppingList eventId={eventId} items={items} />
      </section>

      <section>
        <div className="mb-4 border-t border-line-soft pt-8">
          <h3 className="display-sm text-lg">Gift baskets</h3>
          <p className="mt-0.5 text-[13px] text-muted">
            Build one from a ready-made list, then tick items off as you buy them — they show up in the run above.
          </p>
        </div>
        <BasketBoard eventId={eventId} baskets={baskets} presets={presets} guests={guests} />
      </section>
    </div>
  );
}
