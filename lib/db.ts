import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_PATH = path.join(DATA_DIR, "events.db");

function init(): Database.Database {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      date TEXT,
      start_time TEXT,
      location TEXT,
      guest_target INTEGER,
      budget REAL,
      theme TEXT,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'planning',
      share_token TEXT,
      host_note TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sections (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      section_id TEXT NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      notes TEXT,
      done INTEGER NOT NULL DEFAULT 0,
      due_date TEXT,
      cost_estimate REAL,
      cost_actual REAL,
      assignee TEXT,
      priority TEXT NOT NULL DEFAULT 'normal',
      sort_order INTEGER NOT NULL DEFAULT 0,
      source TEXT NOT NULL DEFAULT 'custom'
    );

    CREATE TABLE IF NOT EXISTS guests (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      rsvp TEXT NOT NULL DEFAULT 'pending',
      party_size INTEGER NOT NULL DEFAULT 1,
      dietary TEXT,
      guest_group TEXT,
      notes TEXT,
      gift_note TEXT,
      responded_at TEXT
    );

    CREATE TABLE IF NOT EXISTS baskets (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      recipient TEXT,
      budget REAL,
      theme TEXT,
      status TEXT NOT NULL DEFAULT 'planning',
      notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS basket_items (
      id TEXT PRIMARY KEY,
      basket_id TEXT NOT NULL REFERENCES baskets(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      qty INTEGER NOT NULL DEFAULT 1,
      price REAL,
      purchased INTEGER NOT NULL DEFAULT 0,
      source TEXT,
      notes TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS dismissed (
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      key TEXT NOT NULL,
      PRIMARY KEY (event_id, key)
    );

    CREATE INDEX IF NOT EXISTS idx_sections_event ON sections(event_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_event ON tasks(event_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_section ON tasks(section_id);
    CREATE INDEX IF NOT EXISTS idx_guests_event ON guests(event_id);
    CREATE INDEX IF NOT EXISTS idx_baskets_event ON baskets(event_id);
    CREATE INDEX IF NOT EXISTS idx_basket_items_basket ON basket_items(basket_id);
  `);
  migrate(db);
  return db;
}

/** Columns added after the first release; existing .db files need them backfilled. */
function migrate(db: Database.Database) {
  const add = (table: string, column: string, decl: string) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!cols.some((c) => c.name === column)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${decl}`);
    }
  };
  add("events", "share_token", "TEXT");
  add("events", "host_note", "TEXT");
  add("guests", "responded_at", "TEXT");
  db.exec(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_events_token ON events(share_token) WHERE share_token IS NOT NULL`,
  );
}

const g = globalThis as unknown as { __eventDb?: Database.Database };
export const db: Database.Database = g.__eventDb ?? (g.__eventDb = init());

export const uid = () => crypto.randomUUID().slice(0, 12);

/** Unguessable id for public RSVP links. */
export const token = () => crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().slice(0, 8);
