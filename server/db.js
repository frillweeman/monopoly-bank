const path = require("path");
const Database = require("better-sqlite3");

const db = new Database(path.join(__dirname, "data", "game.db"));
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS players (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    photo_path TEXT,
    balance INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS cards (
    card_id TEXT PRIMARY KEY,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('player','bank','pot')),
    entity_id INTEGER
  );

  CREATE TABLE IF NOT EXISTS pot (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    balance INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_type TEXT NOT NULL CHECK (from_type IN ('player','bank','pot')),
    from_id INTEGER,
    to_type TEXT NOT NULL CHECK (to_type IN ('player','bank','pot')),
    to_id INTEGER,
    amount INTEGER NOT NULL,
    label TEXT,
    voided INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

db.prepare(`INSERT OR IGNORE INTO pot (id, balance) VALUES (1, 0)`).run();

module.exports = db;
