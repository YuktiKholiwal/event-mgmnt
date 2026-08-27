import type { EventRow, GuestRow } from "./types";
import { fmtDateLong, fmtTime } from "./format";

export interface Draft {
  key: string;
  label: string;
  blurb: string;
  subject: string;
  body: string;
  /** Who this one is aimed at, so the send links target the right people. */
  audience: (g: GuestRow) => boolean;
  audienceLabel: string;
}

const when = (e: EventRow) => {
  const d = fmtDateLong(e.date);
  const t = e.start_time ? ` at ${fmtTime(e.start_time)}` : "";
  return e.date ? `${d}${t}` : "date to be confirmed";
};

const whereLine = (e: EventRow) => (e.location ? `\nWhere: ${e.location}` : "");

export function buildDrafts(event: EventRow, rsvpUrl: string | null): Draft[] {
  const link = rsvpUrl ? `\n\nRSVP here: ${rsvpUrl}` : "";
  const host = event.host_note?.trim() ? `\n\n${event.host_note.trim()}` : "";

  return [
    {
      key: "invite",
      label: "Invitation",
      blurb: "The first send. Everything they need plus a one-tap RSVP.",
      subject: `You're invited — ${event.title}`,
      body: `You're invited to ${event.title}!\n\nWhen: ${when(event)}${whereLine(event)}${host}${link}\n\nHope you can make it.`,
      audience: () => true,
      audienceLabel: "everyone on the list",
    },
    {
      key: "reminder",
      label: "RSVP nudge",
      blurb: "For the people who haven't answered yet.",
      subject: `Can you make ${event.title}?`,
      body: `Hi! Just checking in about ${event.title} — ${when(event)}.\n\nI need a rough headcount, so a quick yes or no would really help.${link}`,
      audience: (g) => g.rsvp === "pending",
      audienceLabel: "guests who haven't replied",
    },
    {
      key: "details",
      label: "Day-before details",
      blurb: "Address, timing and anything they should bring.",
      subject: `${event.title} — details for tomorrow`,
      body: `Looking forward to seeing you at ${event.title}.\n\nWhen: ${when(event)}${whereLine(event)}\n\nParking: \nDoor code / who to ask for: \nAnything to bring: ${host}\n\nSee you there!`,
      audience: (g) => g.rsvp === "yes" || g.rsvp === "maybe",
      audienceLabel: "everyone coming",
    },
    {
      key: "dietary",
      label: "Dietary check",
      blurb: "Ask before you plan the menu, not after.",
      subject: `Quick question about ${event.title}`,
      body: `Planning the food for ${event.title} — is there anything you don't eat, or any allergies I should know about?\n\nJust reply here and I'll sort it.`,
      audience: (g) => g.rsvp === "yes" || g.rsvp === "maybe",
      audienceLabel: "everyone coming",
    },
    {
      key: "thanks",
      label: "Thank you",
      blurb: "Send it the day after, while it's still fresh.",
      subject: `Thank you — ${event.title}`,
      body: `Thank you so much for coming to ${event.title}. It wouldn't have been the same without you.\n\nHope to see you again soon.`,
      audience: (g) => g.rsvp === "yes",
      audienceLabel: "everyone who came",
    },
  ];
}

export function mailtoLink(draft: Draft, guests: GuestRow[]): string {
  const emails = guests
    .filter(draft.audience)
    .map((g) => g.email?.trim())
    .filter((e): e is string => !!e);
  // Recipients go in bcc so the guest list stays private.
  const params = new URLSearchParams({ subject: draft.subject, body: draft.body });
  if (emails.length) params.set("bcc", emails.join(","));
  return `mailto:?${params.toString()}`;
}

export function smsLink(draft: Draft): string {
  return `sms:?&body=${encodeURIComponent(draft.body)}`;
}

export function countAudience(draft: Draft, guests: GuestRow[]): number {
  return guests.filter(draft.audience).length;
}

export function withEmail(draft: Draft, guests: GuestRow[]): number {
  return guests.filter(draft.audience).filter((g) => g.email?.trim()).length;
}
