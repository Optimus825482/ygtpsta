import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

declare global {
  var __arsivDb: Database.Database | undefined;
}

export function dbPath(): string {
  return process.env.DB_PATH || path.join(process.cwd(), "data", "app.db");
}

export function db(): Database.Database {
  if (global.__arsivDb) return global.__arsivDb;
  const p = dbPath();
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const d = new Database(p);
  d.pragma("journal_mode = WAL");
  d.pragma("synchronous = NORMAL");
  d.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY,
      path TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      ext TEXT NOT NULL,
      group_name TEXT NOT NULL,
      type_name TEXT,
      size_kb INTEGER NOT NULL DEFAULT 0,
      doc_date TEXT,
      year INTEGER,
      subject TEXT,
      sender TEXT,
      attachment TEXT,
      text TEXT,
      mail_hash TEXT,
      indexed_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_documents_group ON documents(group_name);
    CREATE INDEX IF NOT EXISTS idx_documents_year ON documents(year);
    CREATE INDEX IF NOT EXISTS idx_documents_ext ON documents(ext);
    CREATE TABLE IF NOT EXISTS mails (
      hash TEXT PRIMARY KEY,
      date TEXT,
      sender TEXT,
      subject TEXT,
      body TEXT
    );
    CREATE VIRTUAL TABLE IF NOT EXISTS documents_fts USING fts5(
      name, subject, sender, attachment, text, tokenize = 'unicode61'
    );
  `);
  global.__arsivDb = d;
  return d;
}

export function getSetting(key: string): string | null {
  const row = db().prepare("SELECT value FROM settings WHERE key = ?").get(key) as
    | { value: string }
    | undefined;
  return row?.value ?? null;
}

export function setSetting(key: string, value: string): void {
  db()
    .prepare(
      "INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    )
    .run(key, value);
}

