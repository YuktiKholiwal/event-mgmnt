import { db, token, uid } from "./db";
import { templateFor } from "./templates";
import { BASKET_BY_KEY } from "./baskets";
import type {
  BasketItemRow,
  BasketRow,
  BasketWithItems,
  EventRow,
  GuestRow,
  SectionRow,
  SectionWithTasks,
  TaskRow,
} from "./types";

const nowIso = () => new Date().toISOString();

const localIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function shiftDate(base: string | null, offsetDays: number | undefined): string | null {
  if (!base || offsetDays === undefined) return null;
  const d = new Date(base + "T00:00:00");
  if (Number.isNaN(d.getTime())) return null;
  d.setDate(d.getDate() - offsetDays);
  return localIso(d);
}

const daysBetween = (fromIso: string, toIso: string) =>
  Math.round((new Date(toIso + "T00:00:00").getTime() - new Date(fromIso + "T00:00:00").getTime()) / 86_400_000);

/**
 * Templates assume a long runway — a wedding task sits 300 days out. When the real
 * runway is shorter, clamping everything to today buries you on day one and destroys
 * the ordering the template encodes. So compress the whole schedule proportionally
 * instead: the same sequence, squeezed into the time you actually have.
 */
export function makeScheduler(eventDate: string | null, maxOffset: number, today = new Date()) {
  const todayIso = localIso(today);
  const runway = eventDate ? daysBetween(todayIso, eventDate) : null;
  // Past events keep their original dates; only a live, too-short runway compresses.
  const compress = runway !== null && runway > 0 && maxOffset > runway;
  const scale = compress ? runway / maxOffset : 1;

  return (offsetDays: number | undefined): string | null => {
    if (!eventDate || offsetDays === undefined) return null;
    // Negative offsets land after the event and are left alone.
    const o = offsetDays > 0 ? Math.round(offsetDays * scale) : offsetDays;
    const due = shiftDate(eventDate, o);
    if (!due) return null;
    if (runway !== null && runway >= 0 && due < todayIso) return todayIso;
    return due;
  };
}

/** Single-task scheduling with no compression context (accepted suggestions). */
export function scheduleDate(eventDate: string | null, offsetDays: number | undefined): string | null {
  const due = shiftDate(eventDate, offsetDays);
  if (!due || !eventDate) return due;
  const today = localIso(new Date());
  if (eventDate < today) return due;
  return due < today ? today : due;
}

/* ---------- events ---------- */

export interface EventSummary extends EventRow {
  task_total: number;
  task_done: number;
  guest_total: number;
  guest_yes: number;
  basket_total: number;
}

export function listEvents(): EventSummary[] {
  return db
    .prepare(
      `SELECT e.*,
        (SELECT COUNT(*) FROM tasks t WHERE t.event_id = e.id) AS task_total,
        (SELECT COUNT(*) FROM tasks t WHERE t.event_id = e.id AND t.done = 1) AS task_done,
        (SELECT COUNT(*) FROM guests g WHERE g.event_id = e.id) AS guest_total,
        (SELECT COALESCE(SUM(g.party_size), 0) FROM guests g WHERE g.event_id = e.id AND g.rsvp = 'yes') AS guest_yes,
        (SELECT COUNT(*) FROM baskets b WHERE b.event_id = e.id) AS basket_total
       FROM events e
       ORDER BY CASE WHEN e.date IS NULL THEN 1 ELSE 0 END, e.date ASC, e.created_at DESC`,
    )
    .all() as EventSummary[];
}

export function getEvent(id: string): EventRow | undefined {
  return db.prepare(`SELECT * FROM events WHERE id = ?`).get(id) as EventRow | undefined;
}

export interface CreateEventInput {
  title: string;
  type: string;
  date?: string | null;
  start_time?: string | null;
  location?: string | null;
  guest_target?: number | null;
  budget?: number | null;
  theme?: string | null;
  notes?: string | null;
  host_note?: string | null;
  /** Section titles to build. Omit for the full template. */
  sections?: string[];
}

export function createEvent(input: CreateEventInput): string {
  const tpl = templateFor(input.type);
  const id = uid();
  const date = input.date || null;

  db.transaction(() => {
    db.prepare(
      `INSERT INTO events (id, title, type, date, start_time, location, guest_target, budget, theme, notes, status, created_at)
       VALUES (@id, @title, @type, @date, @start_time, @location, @guest_target, @budget, @theme, @notes, 'planning', @created_at)`,
    ).run({
      id,
      title: input.title,
      type: input.type,
      date,
      start_time: input.start_time || null,
      location: input.location || null,
      guest_target: input.guest_target ?? tpl.defaultGuests,
      budget: input.budget ?? null,
      theme: input.theme || null,
      notes: input.notes || null,
      created_at: nowIso(),
    });

    const insSection = db.prepare(
      `INSERT INTO sections (id, event_id, title, icon, sort_order) VALUES (?, ?, ?, ?, ?)`,
    );
    const insTask = db.prepare(
      `INSERT INTO tasks (id, event_id, section_id, title, notes, due_date, cost_estimate, priority, sort_order, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'template')`,
    );

    const wanted = input.sections?.length ? new Set(input.sections) : null;
    const chosen = wanted ? tpl.sections.filter((s) => wanted.has(s.title)) : tpl.sections;

    const maxOffset = Math.max(
      0,
      ...chosen.flatMap((s) => s.tasks.map((t) => t.offset ?? 0)),
    );
    const schedule = makeScheduler(date, maxOffset);

    chosen.forEach((s, si) => {
      const sid = uid();
      insSection.run(sid, id, s.title, s.icon, si);
      s.tasks.forEach((t, ti) => {
        insTask.run(
          uid(),
          id,
          sid,
          t.title,
          t.notes ?? null,
          schedule(t.offset),
          t.cost ?? null,
          t.priority ?? "normal",
          ti,
        );
      });
    });
  })();

  return id;
}

export function updateEvent(id: string, patch: Partial<CreateEventInput> & { status?: string }) {
  const current = getEvent(id);
  if (!current) return;
  const next = { ...current, ...patch };
  db.prepare(
    `UPDATE events SET title=@title, date=@date, start_time=@start_time, location=@location,
       guest_target=@guest_target, budget=@budget, theme=@theme, notes=@notes, host_note=@host_note,
       status=@status WHERE id=@id`,
  ).run({
    id,
    title: next.title,
    date: next.date || null,
    start_time: next.start_time || null,
    location: next.location || null,
    guest_target: next.guest_target ?? null,
    budget: next.budget ?? null,
    theme: next.theme || null,
    notes: next.notes || null,
    host_note: next.host_note || null,
    status: next.status ?? "planning",
  });

  // Re-anchor template due dates when the event date moves.
  if (patch.date !== undefined && patch.date !== current.date && patch.date) {
    const tpl = templateFor(current.type);
    const offsets = new Map<string, number>();
    for (const s of tpl.sections) {
      for (const t of s.tasks) {
        if (t.offset !== undefined) offsets.set(t.title.toLowerCase(), t.offset);
      }
    }
    const tasks = db.prepare(`SELECT id, title FROM tasks WHERE event_id = ? AND source = 'template'`).all(id) as {
      id: string;
      title: string;
    }[];
    const present = tasks
      .map((t) => offsets.get(t.title.toLowerCase()))
      .filter((o): o is number => o !== undefined);
    const schedule = makeScheduler(patch.date, Math.max(0, ...present));
    const upd = db.prepare(`UPDATE tasks SET due_date = ? WHERE id = ?`);
    db.transaction(() => {
      for (const t of tasks) {
        const off = offsets.get(t.title.toLowerCase());
        if (off !== undefined) upd.run(schedule(off), t.id);
      }
    })();
  }
}

export function deleteEvent(id: string) {
  db.prepare(`DELETE FROM events WHERE id = ?`).run(id);
}

/* ---------- sections & tasks ---------- */

export function getSections(eventId: string): SectionWithTasks[] {
  const sections = db
    .prepare(`SELECT * FROM sections WHERE event_id = ? ORDER BY sort_order, rowid`)
    .all(eventId) as SectionRow[];
  const tasks = db
    .prepare(`SELECT * FROM tasks WHERE event_id = ? ORDER BY sort_order, rowid`)
    .all(eventId) as TaskRow[];
  return sections.map((s) => ({ ...s, tasks: tasks.filter((t) => t.section_id === s.id) }));
}

export function addSection(eventId: string, title: string, icon = "📌"): string {
  const max = db.prepare(`SELECT COALESCE(MAX(sort_order), -1) AS m FROM sections WHERE event_id = ?`).get(eventId) as {
    m: number;
  };
  const id = uid();
  db.prepare(`INSERT INTO sections (id, event_id, title, icon, sort_order) VALUES (?, ?, ?, ?, ?)`).run(
    id,
    eventId,
    title,
    icon,
    max.m + 1,
  );
  return id;
}

export function renameSection(id: string, title: string) {
  db.prepare(`UPDATE sections SET title = ? WHERE id = ?`).run(title, id);
}

export function deleteSection(id: string) {
  db.prepare(`DELETE FROM sections WHERE id = ?`).run(id);
}

export function findOrCreateSection(eventId: string, title: string, icon = "📌"): string {
  const found = db
    .prepare(`SELECT id FROM sections WHERE event_id = ? AND LOWER(title) = LOWER(?)`)
    .get(eventId, title) as { id: string } | undefined;
  return found?.id ?? addSection(eventId, title, icon);
}

export interface TaskInput {
  title: string;
  notes?: string | null;
  due_date?: string | null;
  cost_estimate?: number | null;
  cost_actual?: number | null;
  assignee?: string | null;
  priority?: string;
  source?: string;
}

export function addTask(eventId: string, sectionId: string, input: TaskInput): string {
  const max = db.prepare(`SELECT COALESCE(MAX(sort_order), -1) AS m FROM tasks WHERE section_id = ?`).get(sectionId) as {
    m: number;
  };
  const id = uid();
  db.prepare(
    `INSERT INTO tasks (id, event_id, section_id, title, notes, due_date, cost_estimate, cost_actual, assignee, priority, sort_order, source)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    eventId,
    sectionId,
    input.title,
    input.notes ?? null,
    input.due_date ?? null,
    input.cost_estimate ?? null,
    input.cost_actual ?? null,
    input.assignee ?? null,
    input.priority ?? "normal",
    max.m + 1,
    input.source ?? "custom",
  );
  return id;
}

export function updateTask(id: string, patch: Partial<TaskRow>) {
  const cur = db.prepare(`SELECT * FROM tasks WHERE id = ?`).get(id) as TaskRow | undefined;
  if (!cur) return;
  const n = { ...cur, ...patch };
  db.prepare(
    `UPDATE tasks SET title=@title, notes=@notes, done=@done, due_date=@due_date, cost_estimate=@cost_estimate,
       cost_actual=@cost_actual, assignee=@assignee, priority=@priority WHERE id=@id`,
  ).run({
    id,
    title: n.title,
    notes: n.notes ?? null,
    done: n.done ? 1 : 0,
    due_date: n.due_date ?? null,
    cost_estimate: n.cost_estimate ?? null,
    cost_actual: n.cost_actual ?? null,
    assignee: n.assignee ?? null,
    priority: n.priority ?? "normal",
  });
}

export function deleteTask(id: string) {
  db.prepare(`DELETE FROM tasks WHERE id = ?`).run(id);
}

export function moveTask(id: string, sectionId: string) {
  const max = db.prepare(`SELECT COALESCE(MAX(sort_order), -1) AS m FROM tasks WHERE section_id = ?`).get(sectionId) as {
    m: number;
  };
  db.prepare(`UPDATE tasks SET section_id = ?, sort_order = ? WHERE id = ?`).run(sectionId, max.m + 1, id);
}

/* ---------- guests ---------- */

export function getGuests(eventId: string): GuestRow[] {
  return db.prepare(`SELECT * FROM guests WHERE event_id = ? ORDER BY rowid`).all(eventId) as GuestRow[];
}

export function addGuest(eventId: string, g: Partial<GuestRow> & { name: string }): string {
  const id = uid();
  db.prepare(
    `INSERT INTO guests (id, event_id, name, email, phone, rsvp, party_size, dietary, guest_group, notes, gift_note, responded_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    eventId,
    g.name,
    g.email ?? null,
    g.phone ?? null,
    g.rsvp ?? "pending",
    g.party_size ?? 1,
    g.dietary ?? null,
    g.guest_group ?? null,
    g.notes ?? null,
    g.gift_note ?? null,
    g.responded_at ?? null,
  );
  return id;
}

export function updateGuest(id: string, patch: Partial<GuestRow>) {
  const cur = db.prepare(`SELECT * FROM guests WHERE id = ?`).get(id) as GuestRow | undefined;
  if (!cur) return;
  const n = { ...cur, ...patch };
  db.prepare(
    `UPDATE guests SET name=@name, email=@email, phone=@phone, rsvp=@rsvp, party_size=@party_size,
       dietary=@dietary, guest_group=@guest_group, notes=@notes, gift_note=@gift_note,
       responded_at=@responded_at WHERE id=@id`,
  ).run({
    id,
    name: n.name,
    email: n.email ?? null,
    phone: n.phone ?? null,
    rsvp: n.rsvp,
    party_size: Number(n.party_size) || 1,
    dietary: n.dietary ?? null,
    guest_group: n.guest_group ?? null,
    notes: n.notes ?? null,
    gift_note: n.gift_note ?? null,
    responded_at: n.responded_at ?? null,
  });
}

export function deleteGuest(id: string) {
  db.prepare(`DELETE FROM guests WHERE id = ?`).run(id);
}

/* ---------- baskets ---------- */

export function getBaskets(eventId: string): BasketWithItems[] {
  const baskets = db
    .prepare(`SELECT * FROM baskets WHERE event_id = ? ORDER BY created_at`)
    .all(eventId) as BasketRow[];
  if (baskets.length === 0) return [];
  const ids = baskets.map((b) => b.id);
  const items = db
    .prepare(`SELECT * FROM basket_items WHERE basket_id IN (${ids.map(() => "?").join(",")}) ORDER BY sort_order, rowid`)
    .all(...ids) as BasketItemRow[];
  return baskets.map((b) => ({ ...b, items: items.filter((i) => i.basket_id === b.id) }));
}

export function addBasket(eventId: string, name: string, opts: Partial<BasketRow> = {}): string {
  const id = uid();
  db.prepare(
    `INSERT INTO baskets (id, event_id, name, recipient, budget, theme, status, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    eventId,
    name,
    opts.recipient ?? null,
    opts.budget ?? null,
    opts.theme ?? null,
    opts.status ?? "planning",
    opts.notes ?? null,
    nowIso(),
  );
  return id;
}

export function addBasketFromTemplate(eventId: string, key: string, recipient?: string): string {
  const tpl = BASKET_BY_KEY[key];
  if (!tpl) throw new Error(`Unknown basket template: ${key}`);
  const id = addBasket(eventId, tpl.name, { budget: tpl.budget, recipient: recipient ?? null, notes: tpl.blurb });
  const ins = db.prepare(
    `INSERT INTO basket_items (id, basket_id, name, qty, price, notes, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  db.transaction(() => {
    tpl.items.forEach((i, idx) => ins.run(uid(), id, i.name, i.qty ?? 1, i.price ?? null, i.notes ?? null, idx));
  })();
  return id;
}

export function updateBasket(id: string, patch: Partial<BasketRow>) {
  const cur = db.prepare(`SELECT * FROM baskets WHERE id = ?`).get(id) as BasketRow | undefined;
  if (!cur) return;
  const n = { ...cur, ...patch };
  db.prepare(
    `UPDATE baskets SET name=@name, recipient=@recipient, budget=@budget, theme=@theme, status=@status, notes=@notes WHERE id=@id`,
  ).run({
    id,
    name: n.name,
    recipient: n.recipient ?? null,
    budget: n.budget ?? null,
    theme: n.theme ?? null,
    status: n.status,
    notes: n.notes ?? null,
  });
}

export function deleteBasket(id: string) {
  db.prepare(`DELETE FROM baskets WHERE id = ?`).run(id);
}

export function addBasketItem(basketId: string, item: Partial<BasketItemRow> & { name: string }): string {
  const max = db.prepare(`SELECT COALESCE(MAX(sort_order), -1) AS m FROM basket_items WHERE basket_id = ?`).get(
    basketId,
  ) as { m: number };
  const id = uid();
  db.prepare(
    `INSERT INTO basket_items (id, basket_id, name, qty, price, purchased, source, notes, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    basketId,
    item.name,
    item.qty ?? 1,
    item.price ?? null,
    item.purchased ?? 0,
    item.source ?? null,
    item.notes ?? null,
    max.m + 1,
  );
  return id;
}

export function updateBasketItem(id: string, patch: Partial<BasketItemRow>) {
  const cur = db.prepare(`SELECT * FROM basket_items WHERE id = ?`).get(id) as BasketItemRow | undefined;
  if (!cur) return;
  const n = { ...cur, ...patch };
  db.prepare(
    `UPDATE basket_items SET name=@name, qty=@qty, price=@price, purchased=@purchased, source=@source, notes=@notes WHERE id=@id`,
  ).run({
    id,
    name: n.name,
    qty: Number(n.qty) || 1,
    price: n.price ?? null,
    purchased: n.purchased ? 1 : 0,
    source: n.source ?? null,
    notes: n.notes ?? null,
  });
}

export function deleteBasketItem(id: string) {
  db.prepare(`DELETE FROM basket_items WHERE id = ?`).run(id);
}

/* ---------- suggestions ---------- */

export function getDismissed(eventId: string): string[] {
  return (db.prepare(`SELECT key FROM dismissed WHERE event_id = ?`).all(eventId) as { key: string }[]).map(
    (r) => r.key,
  );
}

export function dismissSuggestion(eventId: string, key: string) {
  db.prepare(`INSERT OR IGNORE INTO dismissed (event_id, key) VALUES (?, ?)`).run(eventId, key);
}

export function resetDismissed(eventId: string) {
  db.prepare(`DELETE FROM dismissed WHERE event_id = ?`).run(eventId);
}

/* ---------- sharing & public RSVP ---------- */

/** Mints the share token on first use so links stay stable once handed out. */
export function ensureShareToken(eventId: string): string | null {
  const row = db.prepare(`SELECT share_token FROM events WHERE id = ?`).get(eventId) as
    | { share_token: string | null }
    | undefined;
  if (!row) return null;
  if (row.share_token) return row.share_token;
  const t = token();
  db.prepare(`UPDATE events SET share_token = ? WHERE id = ?`).run(t, eventId);
  return t;
}

export function revokeShareToken(eventId: string) {
  db.prepare(`UPDATE events SET share_token = NULL WHERE id = ?`).run(eventId);
}

export function getEventByToken(t: string): EventRow | undefined {
  return db.prepare(`SELECT * FROM events WHERE share_token = ?`).get(t) as EventRow | undefined;
}

const normalizeName = (n: string) => n.trim().toLowerCase().replace(/\s+/g, " ");

export interface RsvpSubmission {
  name: string;
  rsvp: "yes" | "no" | "maybe";
  party_size?: number;
  dietary?: string | null;
  note?: string | null;
  email?: string | null;
}

/**
 * A guest replying through the public link. Matches an existing invitee by name
 * so the host's list updates in place rather than growing duplicates.
 */
export function submitRsvp(shareToken: string, sub: RsvpSubmission): { ok: boolean; matched: boolean } {
  const event = getEventByToken(shareToken);
  if (!event) return { ok: false, matched: false };

  const target = normalizeName(sub.name);
  if (!target) return { ok: false, matched: false };

  const existing = (getGuests(event.id) as GuestRow[]).find((g) => normalizeName(g.name) === target);
  const now = new Date().toISOString();
  const party = Math.max(1, Number(sub.party_size) || 1);

  if (existing) {
    updateGuest(existing.id, {
      rsvp: sub.rsvp,
      party_size: party,
      dietary: sub.dietary?.trim() || existing.dietary,
      email: sub.email?.trim() || existing.email,
      notes: sub.note?.trim() || existing.notes,
      responded_at: now,
    });
    return { ok: true, matched: true };
  }

  addGuest(event.id, {
    name: sub.name.trim(),
    rsvp: sub.rsvp,
    party_size: party,
    dietary: sub.dietary?.trim() || null,
    email: sub.email?.trim() || null,
    notes: sub.note?.trim() || null,
    responded_at: now,
  });
  return { ok: true, matched: false };
}

/* ---------- shopping list ---------- */

export interface ShopItem {
  key: string;
  kind: "basket" | "task";
  id: string;
  group: string;
  groupIcon: string;
  name: string;
  qty: number;
  price: number | null;
  bought: boolean;
  where: string | null;
  note: string | null;
}

/** Everything that has to be bought or paid for, pulled from baskets and costed tasks. */
export function getShoppingList(eventId: string): ShopItem[] {
  const out: ShopItem[] = [];

  for (const b of getBaskets(eventId)) {
    for (const i of b.items) {
      out.push({
        key: `basket:${i.id}`,
        kind: "basket",
        id: i.id,
        group: b.name,
        groupIcon: "🎁",
        name: i.name,
        qty: i.qty,
        price: i.price,
        bought: !!i.purchased,
        where: i.source,
        note: i.notes,
      });
    }
  }

  for (const sec of getSections(eventId)) {
    for (const t of sec.tasks) {
      if (t.cost_estimate == null && t.cost_actual == null) continue;
      out.push({
        key: `task:${t.id}`,
        kind: "task",
        id: t.id,
        group: sec.title,
        groupIcon: sec.icon,
        name: t.title,
        qty: 1,
        price: t.cost_actual ?? t.cost_estimate,
        bought: !!t.done,
        where: null,
        note: t.notes,
      });
    }
  }

  return out;
}

/** Ad-hoc shopping additions live as costed tasks in their own section. */
export function addShoppingItem(eventId: string, name: string, price: number | null): string {
  const sectionId = findOrCreateSection(eventId, "Shopping List", "🛒");
  return addTask(eventId, sectionId, { title: name, cost_estimate: price, source: "shopping" });
}
