"use client";

import { useMemo, useState, useTransition } from "react";
import type { EventRow, GuestRow } from "@/lib/types";
import { buildDrafts, countAudience, mailtoLink, smsLink, withEmail } from "@/lib/messages";
import { ensureShareTokenAction, revokeShareTokenAction, updateEventAction } from "@/app/actions";
import { btnGhost, btnPrimary } from "./ui";

export default function InvitePanel({
  event,
  guests,
  shareToken,
}: {
  event: EventRow;
  guests: GuestRow[];
  shareToken: string | null;
}) {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // The prop is the source of truth; server revalidation keeps it current.
  const token = shareToken;
  // The public URL depends on how this machine is reached, so it's read from the
  // browser when the panel is opened rather than guessed on the server.
  const rsvpUrl = token && origin ? `${origin}/rsvp/${token}` : null;
  const drafts = useMemo(() => buildDrafts(event, rsvpUrl), [event, rsvpUrl]);

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  }

  const responded = guests.filter((g) => g.responded_at).length;

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-raised text-base">📨</span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold">Invite &amp; collect RSVPs</p>
          <p className="text-[12px] text-muted">
            {token
              ? responded > 0
                ? `${responded} ${responded === 1 ? "guest has" : "guests have"} replied through your link.`
                : "Share the link — replies land in your guest list automatically."
              : "Create a link guests can open to reply themselves."}
          </p>
        </div>
        {!token ? (
          <button
            onClick={() => {
              setOrigin(window.location.origin);
              start(async () => {
                await ensureShareTokenAction(event.id);
                setOpen("share");
              });
            }}
            disabled={pending}
            className={btnPrimary}
          >
            {pending ? "Creating…" : "Create RSVP link"}
          </button>
        ) : (
          <button
            onClick={() => {
              setOrigin(window.location.origin);
              setOpen(open === "share" ? null : "share");
            }}
            className={btnGhost}
          >
            {open === "share" ? "Close" : "Link & messages"}
          </button>
        )}
      </div>

      {token && open === "share" && (
        <div className="space-y-6 border-t border-line-soft inset-panel px-4 py-5 sm:px-5 rise">
          {/* the link itself */}
          <div>
            <p className="eyebrow mb-2">Your RSVP link</p>
            <div className="flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-lg border border-line bg-surface px-3 py-2 text-[12.5px] text-muted">
                {rsvpUrl ?? "…"}
              </code>
              <button onClick={() => rsvpUrl && copy(rsvpUrl, "link")} className={btnPrimary}>
                {copied === "link" ? "Copied ✓" : "Copy link"}
              </button>
              {rsvpUrl && (
                <a href={rsvpUrl} target="_blank" rel="noreferrer" className={btnGhost}>
                  Preview
                </a>
              )}
            </div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-faint">
              Anyone with this link can reply, but they can&rsquo;t see your plan, budget or guest list. Guests are
              matched by name, so replies update the person already on your list.
            </p>
          </div>

          {/* note shown on the invite page */}
          <div>
            <p className="eyebrow mb-2">Note shown on the invite page</p>
            <textarea
              defaultValue={event.host_note ?? ""}
              onBlur={(e) =>
                e.target.value !== (event.host_note ?? "") &&
                start(() => updateEventAction(event.id, { host_note: e.target.value || null }))
              }
              rows={2}
              placeholder="Dress code, parking, what to bring, please no gifts…"
              className="field resize-y"
            />
          </div>

          {/* ready-to-send messages */}
          <div>
            <p className="eyebrow mb-2">Ready to send</p>
            <div className="space-y-2">
              {drafts.map((d) => {
                const n = countAudience(d, guests);
                const emails = withEmail(d, guests);
                const isOpen = open === `d:${d.key}`;
                return (
                  <div key={d.key} className="rounded-xl border border-line bg-surface">
                    <button
                      onClick={() => setOpen(isOpen ? "share" : `d:${d.key}`)}
                      className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left"
                    >
                      <span className="flex-1">
                        <span className="block text-[13.5px] font-medium">{d.label}</span>
                        <span className="block text-[12px] text-muted">{d.blurb}</span>
                      </span>
                      <span className="shrink-0 text-[11.5px] text-faint">
                        {n} {n === 1 ? "person" : "people"}
                      </span>
                      <span className="shrink-0 text-[11px] text-faint">{isOpen ? "▴" : "▾"}</span>
                    </button>

                    {isOpen && (
                      <div className="border-t border-line-soft px-3.5 py-3.5 rise">
                        <p className="text-[11.5px] text-faint">Subject</p>
                        <p className="mt-0.5 text-[13px] font-medium">{d.subject}</p>
                        <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-raised px-3 py-2.5 font-sans text-[12.5px] leading-relaxed text-muted">
                          {d.body}
                        </pre>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <button onClick={() => copy(d.body, d.key)} className={btnPrimary}>
                            {copied === d.key ? "Copied ✓" : "Copy text"}
                          </button>
                          <a
                            href={mailtoLink(d, guests)}
                            className={emails === 0 ? `${btnGhost} pointer-events-none opacity-40` : btnGhost}
                          >
                            Email {emails > 0 ? `${emails}` : "—"}
                          </a>
                          <a href={smsLink(d)} className={btnGhost}>
                            Text
                          </a>
                          <span className="text-[11.5px] text-faint">
                            {emails === 0
                              ? `No email addresses on file for ${d.audienceLabel}`
                              : `Goes to ${d.audienceLabel}, bcc'd`}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-line-soft pt-4">
            <p className="text-[11.5px] text-faint">Revoking makes the old link stop working immediately.</p>
            <button
              onClick={() =>
                start(async () => {
                  await revokeShareTokenAction(event.id);
                  setOpen(null);
                })
              }
              className="rounded-full px-2.5 py-1 text-[11px] font-medium text-faint transition hover:bg-accent/10 hover:text-accent"
            >
              Revoke link
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
