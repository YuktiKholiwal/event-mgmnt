"use client";

import { useState, useTransition } from "react";
import { submitRsvpAction } from "@/app/actions";

type Answer = "yes" | "maybe" | "no";

const CHOICES: { id: Answer; label: string; sub: string; on: string }[] = [
  { id: "yes", label: "Count me in", sub: "I'll be there", on: "border-mint bg-mint/10 text-mint" },
  { id: "maybe", label: "Maybe", sub: "I'll try to make it", on: "border-amber bg-amber/10 text-amber" },
  { id: "no", label: "Can't make it", sub: "Sorry to miss it", on: "border-accent bg-accent/10 text-accent" },
];

export default function RsvpForm({ shareToken, eventTitle }: { shareToken: string; eventTitle: string }) {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [party, setParty] = useState("1");
  const [dietary, setDietary] = useState("");
  const [note, setNote] = useState("");
  const [done, setDone] = useState<Answer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (done) {
    return (
      <div className="px-6 py-12 text-center rise">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-raised text-2xl">
          {done === "no" ? "💛" : "🎉"}
        </div>
        <p className="display-sm mt-4 text-xl">
          {done === "yes" ? "You're on the list" : done === "maybe" ? "Noted — a maybe" : "Thanks for letting us know"}
        </p>
        <p className="mx-auto mt-2 max-w-xs text-[13.5px] leading-relaxed text-muted">
          {done === "no"
            ? `We'll miss you at ${eventTitle}.`
            : `The host has your answer for ${eventTitle}. Change it any time by opening this link again.`}
        </p>
        <button
          onClick={() => {
            setDone(null);
            setAnswer(null);
          }}
          className="mt-6 text-[13px] font-semibold text-accent hover:text-accent-deep"
        >
          Change my answer
        </button>
      </div>
    );
  }

  function submit() {
    if (!answer || !name.trim()) return;
    setError(null);
    start(async () => {
      const res = await submitRsvpAction(shareToken, {
        name: name.trim(),
        rsvp: answer!,
        party_size: answer === "no" ? 1 : Number(party) || 1,
        dietary: dietary.trim() || null,
        note: note.trim() || null,
        email: email.trim() || null,
      });
      if (res.ok) setDone(answer);
      else setError("Something went wrong — check the link and try again.");
    });
  }

  return (
    <div className="space-y-5 px-6 py-7">
      <div className="space-y-2">
        {CHOICES.map((c) => (
          <button
            key={c.id}
            onClick={() => setAnswer(c.id)}
            className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
              answer === c.id ? c.on : "border-line bg-surface hover:border-faint"
            }`}
          >
            <span>
              <span className="block text-[14px] font-semibold">{c.label}</span>
              <span className="block text-[12px] text-muted">{c.sub}</span>
            </span>
            <span
              className={`grid h-5 w-5 place-items-center rounded-full border text-[11px] ${
                answer === c.id ? "border-current" : "border-line"
              }`}
            >
              {answer === c.id ? "✓" : ""}
            </span>
          </button>
        ))}
      </div>

      {answer && (
        <div className="space-y-4 rise">
          <div>
            <label className="eyebrow mb-1.5 block">Your name</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              placeholder="First and last"
              className="field"
            />
            <p className="mt-1.5 text-[11.5px] text-faint">
              Use the name the host would know you by, so it matches their list.
            </p>
          </div>

          {answer !== "no" && (
            <>
              <div>
                <label className="eyebrow mb-1.5 block">How many of you?</label>
                <div className="flex gap-1.5">
                  {["1", "2", "3", "4", "5"].map((n) => (
                    <button
                      key={n}
                      onClick={() => setParty(n)}
                      className={`h-9 w-9 rounded-lg border text-[13px] font-medium transition ${
                        party === n ? "border-accent bg-accent text-white" : "border-line bg-surface hover:border-faint"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    value={party}
                    onChange={(e) => setParty(e.target.value)}
                    className="field w-20"
                    aria-label="Party size"
                  />
                </div>
              </div>
              <div>
                <label className="eyebrow mb-1.5 block">Anything you don&rsquo;t eat?</label>
                <input
                  value={dietary}
                  onChange={(e) => setDietary(e.target.value)}
                  placeholder="Vegetarian, no nuts, gluten-free…"
                  className="field"
                />
              </div>
            </>
          )}

          <div>
            <label className="eyebrow mb-1.5 block">
              Email <span className="normal-case tracking-normal text-faint">(optional)</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="So the host can send details"
              className="field"
            />
          </div>

          <div>
            <label className="eyebrow mb-1.5 block">
              Note for the host <span className="normal-case tracking-normal text-faint">(optional)</span>
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Running late, bringing something, anything else…"
              className="field resize-y"
            />
          </div>

          {error && <p className="text-[13px] text-accent">{error}</p>}

          <button
            onClick={submit}
            disabled={pending || !name.trim()}
            className="w-full rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:bg-accent-deep active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-line disabled:text-faint"
          >
            {pending ? "Sending…" : "Send my answer"}
          </button>
        </div>
      )}
    </div>
  );
}
