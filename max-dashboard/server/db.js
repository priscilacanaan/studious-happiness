import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS entities (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  kind       TEXT NOT NULL CHECK (kind IN ('cliente', 'concorrente')),
  name       TEXT NOT NULL,
  domain     TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS documents (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  title         TEXT NOT NULL,
  doc_type      TEXT NOT NULL DEFAULT 'outro',
  tags          TEXT NOT NULL DEFAULT '',
  original_name TEXT,
  stored_name   TEXT,
  mime          TEXT,
  size          INTEGER NOT NULL DEFAULT 0,
  content_text  TEXT NOT NULL DEFAULT '',
  source_url    TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS links (
  document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  entity_id   INTEGER NOT NULL REFERENCES entities(id)  ON DELETE CASCADE,
  PRIMARY KEY (document_id, entity_id)
);

CREATE TABLE IF NOT EXISTS reports (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_id   INTEGER NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  tier        TEXT NOT NULL DEFAULT 'minimo' CHECK (tier IN ('minimo', 'medio', 'maximo')),
  periodo     TEXT NOT NULL DEFAULT '',
  sections    TEXT NOT NULL DEFAULT '[]',
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_documents_type ON documents(doc_type);
CREATE INDEX IF NOT EXISTS idx_links_entity   ON links(entity_id);
`;

/** Abre (ou cria) o banco SQLite usando o módulo nativo node:sqlite (Node >= 22.13). */
export function openDatabase(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  return db;
}
