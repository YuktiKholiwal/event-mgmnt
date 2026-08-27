"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as q from "@/lib/queries";
import type { BasketItemRow, BasketRow, GuestRow, TaskRow } from "@/lib/types";

const touch = (eventId: string) => {
  revalidatePath("/");
  revalidatePath(`/events/${eventId}`);
};

/* ---------- events ---------- */

export async function createEventAction(input: q.CreateEventInput) {
  const id = q.createEvent(input);
  revalidatePath("/");
  redirect(`/events/${id}`);
}

export async function updateEventAction(id: string, patch: Partial<q.CreateEventInput> & { status?: string }) {
  q.updateEvent(id, patch);
  touch(id);
}

export async function deleteEventAction(id: string) {
  q.deleteEvent(id);
  revalidatePath("/");
  redirect("/");
}

/* ---------- sections ---------- */

export async function addSectionAction(eventId: string, title: string, icon: string) {
  q.addSection(eventId, title, icon || "📌");
  touch(eventId);
}

export async function renameSectionAction(eventId: string, id: string, title: string) {
  q.renameSection(id, title);
  touch(eventId);
}

export async function deleteSectionAction(eventId: string, id: string) {
  q.deleteSection(id);
  touch(eventId);
}

/* ---------- tasks ---------- */

export async function addTaskAction(eventId: string, sectionId: string, input: q.TaskInput) {
  q.addTask(eventId, sectionId, input);
  touch(eventId);
}

export async function updateTaskAction(eventId: string, id: string, patch: Partial<TaskRow>) {
  q.updateTask(id, patch);
  touch(eventId);
}

export async function deleteTaskAction(eventId: string, id: string) {
  q.deleteTask(id);
  touch(eventId);
}

/* ---------- guests ---------- */

export async function addGuestAction(eventId: string, guest: Partial<GuestRow> & { name: string }) {
  q.addGuest(eventId, guest);
  touch(eventId);
}

export async function addGuestsBulkAction(eventId: string, raw: string) {
  const lines = raw
    .split(/[\n,]/)
    .map((l) => l.trim())
    .filter(Boolean);
  for (const line of lines) {
    const emailMatch = line.match(/[\w.+-]+@[\w-]+\.[\w.]+/);
    const name = line.replace(emailMatch?.[0] ?? "", "").replace(/[<>()]/g, "").trim();
    if (!name && !emailMatch) continue;
    q.addGuest(eventId, { name: name || emailMatch![0], email: emailMatch?.[0] ?? null });
  }
  touch(eventId);
}

export async function updateGuestAction(eventId: string, id: string, patch: Partial<GuestRow>) {
  q.updateGuest(id, patch);
  touch(eventId);
}

export async function deleteGuestAction(eventId: string, id: string) {
  q.deleteGuest(id);
  touch(eventId);
}

/* ---------- baskets ---------- */

export async function addBasketAction(eventId: string, name: string, recipient?: string) {
  q.addBasket(eventId, name, { recipient: recipient || null });
  touch(eventId);
}

export async function addBasketFromTemplateAction(eventId: string, key: string, recipient?: string) {
  q.addBasketFromTemplate(eventId, key, recipient);
  touch(eventId);
}

export async function updateBasketAction(eventId: string, id: string, patch: Partial<BasketRow>) {
  q.updateBasket(id, patch);
  touch(eventId);
}

export async function deleteBasketAction(eventId: string, id: string) {
  q.deleteBasket(id);
  touch(eventId);
}

export async function addBasketItemAction(
  eventId: string,
  basketId: string,
  item: Partial<BasketItemRow> & { name: string },
) {
  q.addBasketItem(basketId, item);
  touch(eventId);
}

export async function updateBasketItemAction(eventId: string, id: string, patch: Partial<BasketItemRow>) {
  q.updateBasketItem(id, patch);
  touch(eventId);
}

export async function deleteBasketItemAction(eventId: string, id: string) {
  q.deleteBasketItem(id);
  touch(eventId);
}

/* ---------- suggestions ---------- */

export interface AcceptPayload {
  key: string;
  kind: "task" | "basket" | "tip";
  title: string;
  notes?: string;
  sectionTitle?: string;
  sectionIcon?: string;
  offset?: number;
  basketKey?: string;
}

export async function acceptSuggestionAction(eventId: string, s: AcceptPayload) {
  const event = q.getEvent(eventId);
  if (!event) return;

  if (s.kind === "basket" && s.basketKey) {
    q.addBasketFromTemplate(eventId, s.basketKey);
  } else if (s.kind === "task") {
    const sectionId = q.findOrCreateSection(eventId, s.sectionTitle ?? "Ideas", s.sectionIcon ?? "💡");
    q.addTask(eventId, sectionId, {
      title: s.title,
      notes: s.notes ?? null,
      due_date: q.scheduleDate(event.date, s.offset),
      source: "suggestion",
    });
  }
  q.dismissSuggestion(eventId, s.key);
  touch(eventId);
}

export async function dismissSuggestionAction(eventId: string, key: string) {
  q.dismissSuggestion(eventId, key);
  touch(eventId);
}

export async function resetSuggestionsAction(eventId: string) {
  q.resetDismissed(eventId);
  touch(eventId);
}

/* ---------- sharing ---------- */

export async function ensureShareTokenAction(eventId: string) {
  const t = q.ensureShareToken(eventId);
  touch(eventId);
  return t;
}

export async function revokeShareTokenAction(eventId: string) {
  q.revokeShareToken(eventId);
  touch(eventId);
}

/* ---------- shopping ---------- */

export async function toggleShopItemAction(
  eventId: string,
  kind: "basket" | "task",
  id: string,
  bought: boolean,
) {
  if (kind === "basket") q.updateBasketItem(id, { purchased: bought ? 1 : 0 });
  else q.updateTask(id, { done: bought ? 1 : 0 });
  touch(eventId);
}

export async function addShoppingItemAction(eventId: string, name: string, price: number | null) {
  q.addShoppingItem(eventId, name, price);
  touch(eventId);
}

export async function setShopPriceAction(eventId: string, kind: "basket" | "task", id: string, price: number | null) {
  if (kind === "basket") q.updateBasketItem(id, { price });
  else q.updateTask(id, { cost_estimate: price });
  touch(eventId);
}

/* ---------- public RSVP ---------- */

/**
 * The only write a share-link holder can make. Gated on a valid token, and it can
 * only touch RSVP fields — never the plan, budget or the rest of the guest list.
 */
export async function submitRsvpAction(shareToken: string, sub: q.RsvpSubmission) {
  const result = q.submitRsvp(shareToken, sub);
  const event = q.getEventByToken(shareToken);
  if (event) touch(event.id);
  return result;
}
