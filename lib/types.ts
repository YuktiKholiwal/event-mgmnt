export type RSVP = "pending" | "yes" | "no" | "maybe";
export type EventStatus = "planning" | "confirmed" | "done";
export type BasketStatus = "planning" | "shopping" | "assembled" | "delivered";
export type Priority = "low" | "normal" | "high";

export interface EventRow {
  id: string;
  title: string;
  type: string;
  date: string | null;
  start_time: string | null;
  location: string | null;
  guest_target: number | null;
  budget: number | null;
  theme: string | null;
  notes: string | null;
  status: EventStatus;
  share_token: string | null;
  host_note: string | null;
  created_at: string;
}

export interface SectionRow {
  id: string;
  event_id: string;
  title: string;
  icon: string;
  sort_order: number;
}

export interface TaskRow {
  id: string;
  event_id: string;
  section_id: string;
  title: string;
  notes: string | null;
  done: number;
  due_date: string | null;
  cost_estimate: number | null;
  cost_actual: number | null;
  assignee: string | null;
  priority: Priority;
  sort_order: number;
  source: string;
}

export interface GuestRow {
  id: string;
  event_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  rsvp: RSVP;
  party_size: number;
  dietary: string | null;
  guest_group: string | null;
  notes: string | null;
  gift_note: string | null;
  responded_at: string | null;
}

export interface BasketRow {
  id: string;
  event_id: string;
  name: string;
  recipient: string | null;
  budget: number | null;
  theme: string | null;
  status: BasketStatus;
  notes: string | null;
  created_at: string;
}

export interface BasketItemRow {
  id: string;
  basket_id: string;
  name: string;
  qty: number;
  price: number | null;
  purchased: number;
  source: string | null;
  notes: string | null;
  sort_order: number;
}

export interface SectionWithTasks extends SectionRow {
  tasks: TaskRow[];
}

export interface BasketWithItems extends BasketRow {
  items: BasketItemRow[];
}
