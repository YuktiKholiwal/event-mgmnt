import { notFound } from "next/navigation";
import EventWorkspace from "@/components/EventWorkspace";
import { getBaskets, getDismissed, getEvent, getGuests, getSections, getShoppingList } from "@/lib/queries";
import { buildSuggestions, daysUntil } from "@/lib/suggest";
import { basketsForType } from "@/lib/baskets";
import { templateFor } from "@/lib/templates";

export const dynamic = "force-dynamic";

export default async function EventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab } = await searchParams;
  const event = getEvent(id);
  if (!event) notFound();

  const sections = getSections(id);
  const guests = getGuests(id);
  const baskets = getBaskets(id);
  const dismissed = getDismissed(id);
  const shopItems = getShoppingList(id);
  const suggestions = buildSuggestions({ event, sections, guests, baskets, dismissed });

  return (
    <EventWorkspace
      event={event}
      template={{ label: templateFor(event.type).label, emoji: templateFor(event.type).emoji }}
      sections={sections}
      guests={guests}
      baskets={baskets}
      suggestions={suggestions}
      presets={basketsForType(event.type)}
      days={daysUntil(event.date)}
      dismissedCount={dismissed.length}
      initialTab={tab}
      shopItems={shopItems}
    />
  );
}
