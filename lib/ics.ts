import type { EventRow, SectionWithTasks } from "./types";

const esc = (s: string) =>
  s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Local date-time, no timezone suffix — the event happens where the reader is. */
function localDT(date: string, time: string | null, addHours = 0): string {
  const [h, m] = (time ?? "00:00").split(":").map(Number);
  const d = new Date(date + "T00:00:00");
  d.setHours((h || 0) + addHours, m || 0, 0, 0);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`;
}

/** The event itself, plus every dated task as an all-day reminder. */
export function buildIcs(event: EventRow, sections: SectionWithTasks[], includeTasks: boolean): string {
  const now = stamp(new Date());
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Confetti//Event Planner//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  if (event.date) {
    const desc = [
      event.notes?.trim(),
      event.theme ? `Theme: ${event.theme}` : "",
      event.guest_target ? `Expecting around ${event.guest_target} guests` : "",
    ]
      .filter(Boolean)
      .join("\n");

    lines.push(
      "BEGIN:VEVENT",
      `UID:confetti-${event.id}@local`,
      `DTSTAMP:${now}`,
      event.start_time
        ? `DTSTART:${localDT(event.date, event.start_time)}`
        : `DTSTART;VALUE=DATE:${event.date.replace(/-/g, "")}`,
      event.start_time ? `DTEND:${localDT(event.date, event.start_time, 4)}` : "",
      `SUMMARY:${esc(event.title)}`,
      event.location ? `LOCATION:${esc(event.location)}` : "",
      desc ? `DESCRIPTION:${esc(desc)}` : "",
      "BEGIN:VALARM",
      "TRIGGER:-P1D",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(event.title)} is tomorrow`,
      "END:VALARM",
      "END:VEVENT",
    );
  }

  if (includeTasks) {
    for (const sec of sections) {
      for (const t of sec.tasks) {
        if (!t.due_date || t.done) continue;
        lines.push(
          "BEGIN:VEVENT",
          `UID:confetti-task-${t.id}@local`,
          `DTSTAMP:${now}`,
          `DTSTART;VALUE=DATE:${t.due_date.replace(/-/g, "")}`,
          `SUMMARY:${esc(`${event.title}: ${t.title}`)}`,
          t.notes ? `DESCRIPTION:${esc(t.notes)}` : "",
          "TRANSP:TRANSPARENT",
          "END:VEVENT",
        );
      }
    }
  }

  lines.push("END:VCALENDAR");
  return lines.filter(Boolean).join("\r\n");
}
