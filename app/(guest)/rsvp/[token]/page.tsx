import { notFound } from "next/navigation";
import RsvpForm from "@/components/RsvpForm";
import { getEventByToken } from "@/lib/queries";
import { templateFor } from "@/lib/templates";
import { fmtDateLong, fmtTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const event = getEventByToken(token);
  return { title: event ? `RSVP — ${event.title}` : "RSVP" };
}

export default async function RsvpPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const event = getEventByToken(token);
  if (!event) notFound();

  const tpl = templateFor(event.type);

  return (
    <div className="mx-auto max-w-md pb-10 rise">
      <div className="card overflow-hidden">
        <div className="border-b border-line-soft px-6 py-7 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-raised text-3xl">{tpl.emoji}</div>
          <p className="eyebrow mt-5">You&rsquo;re invited</p>
          <h1 className="display mt-2 text-[2rem]">{event.title}</h1>
          <p className="mt-3 text-[14px] leading-relaxed text-muted">
            {event.date ? fmtDateLong(event.date) : "Date to be confirmed"}
            {event.start_time ? ` · ${fmtTime(event.start_time)}` : ""}
          </p>
          {event.location && <p className="mt-1 text-[14px] text-muted">{event.location}</p>}
          {event.host_note && (
            <p className="mt-4 whitespace-pre-wrap text-[13.5px] leading-relaxed text-muted">{event.host_note}</p>
          )}
        </div>
        <RsvpForm shareToken={token} eventTitle={event.title} />
      </div>
      <p className="mt-5 text-center text-[11.5px] text-faint">Your answer goes straight to the host.</p>
    </div>
  );
}
