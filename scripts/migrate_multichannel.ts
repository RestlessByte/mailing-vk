import { db } from "@/lib/db";

db.exec(`PRAGMA journal_mode=WAL;`);
db.exec(`
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);
`);

db.exec(`
CREATE TABLE IF NOT EXISTS bots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provider TEXT NOT NULL CHECK(provider IN ('vk','tg','wa')),
  name TEXT NOT NULL,
  ext_id TEXT NOT NULL,     -- vk: group_id, tg: bot_username or bot_id, wa: phone_number_id
  token TEXT NOT NULL,      -- vk: group token, tg: bot token, wa: waba token
  confirm TEXT DEFAULT '',  -- vk: callback confirm, wa: verify token; tg: unused
  is_active INTEGER DEFAULT 0,
  ts INTEGER DEFAULT (strftime('%s','now'))
);
`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_bots_provider ON bots(provider);`);

db.exec(`
CREATE TABLE IF NOT EXISTS subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provider TEXT NOT NULL CHECK(provider IN ('vk','tg','wa')),
  user_id TEXT NOT NULL,         -- string: vk user_id, tg user_id, wa whatsapp id
  consent INTEGER NOT NULL DEFAULT 1,
  tags TEXT DEFAULT '',
  ts INTEGER DEFAULT (strftime('%s','now')),
  UNIQUE(provider, user_id)
);
`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_subs_prov ON subscribers(provider);`);

db.exec(`
CREATE TABLE IF NOT EXISTS outbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provider TEXT NOT NULL CHECK(provider IN ('vk','tg','wa')),
  bot_id INTEGER,
  user_id TEXT NOT NULL,
  text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued', -- queued/sent/error
  error TEXT DEFAULT '',
  ts INTEGER DEFAULT (strftime('%s','now'))
);
`);
console.log("DB migrated for multichannel.");
