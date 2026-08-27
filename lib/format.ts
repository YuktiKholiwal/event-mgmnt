const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

function parts(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d);
  return { y, m, d, dow: dt.getDay() };
}

export function fmtDate(iso: string | null): string {
  if (!iso) return "No date yet";
  const p = parts(iso);
  if (!p) return iso;
  return `${DAYS[p.dow].slice(0, 3)}, ${MONTHS[p.m - 1].slice(0, 3)} ${p.d}`;
}

export function fmtDateLong(iso: string | null): string {
  if (!iso) return "No date set";
  const p = parts(iso);
  if (!p) return iso;
  return `${DAYS[p.dow]}, ${MONTHS[p.m - 1]} ${p.d}, ${p.y}`;
}

export function fmtTime(t: string | null): string {
  if (!t) return "";
  const [hRaw, m] = t.split(":").map(Number);
  if (Number.isNaN(hRaw)) return t;
  const suffix = hRaw >= 12 ? "pm" : "am";
  const h = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${h}:${String(m ?? 0).padStart(2, "0")}${suffix}`;
}

export function money(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  return `$${n.toLocaleString("en-US", { maximumFractionDigits: n % 1 === 0 ? 0 : 2 })}`;
}

export function countdown(days: number | null): string {
  if (days === null) return "Date to be decided";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  if (days < 0) return `${Math.abs(days)} days ago`;
  if (days < 14) return `In ${days} days`;
  if (days < 60) return `In ${Math.round(days / 7)} weeks`;
  return `In ${Math.round(days / 30)} months`;
}
