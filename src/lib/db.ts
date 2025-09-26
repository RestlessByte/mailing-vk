import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'app.db');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new Database(DB_FILE);

// Базовая схема
db.exec(`
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE,
  consent INTEGER NOT NULL DEFAULT 0,
  tags TEXT DEFAULT '',
  ts INTEGER NOT NULL DEFAULT (strftime('%s','now'))
);
CREATE TABLE IF NOT EXISTS outbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued', -- queued|sent|error
  error TEXT DEFAULT NULL,
  ts INTEGER NOT NULL DEFAULT (strftime('%s','now'))
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS bots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  group_id INTEGER NOT NULL,
  token TEXT NOT NULL,
  confirm TEXT DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 0,
  ts INTEGER NOT NULL DEFAULT (strftime('%s','now'))
);
-- если нет активного бота — пометим первый попавшийся
UPDATE bots SET is_active=1 WHERE is_active=0 AND id=(SELECT id FROM bots ORDER BY id LIMIT 1);
`);

export const Settings = {
  get(key: string) {
    const r = db.prepare(`SELECT value FROM settings WHERE key=?`).get(key);
    return r?.value ?? null;
  },
  set(key: string, value: string) {
    db.prepare(`INSERT INTO settings(key,value) VALUES(?,?)
                ON CONFLICT(key) DO UPDATE SET value=excluded.value`).run(key, value);
  }
};

export const Bots = {
  list() {
    return db.prepare(`SELECT id, name, group_id, is_active, ts FROM bots ORDER BY id DESC`).all();
  },
  get(id: number) {
    return db.prepare(`SELECT * FROM bots WHERE id=?`).get(id);
  },
  active() {
    return db.prepare(`SELECT * FROM bots WHERE is_active=1 ORDER BY id DESC LIMIT 1`).get();
  },
  create(input: {name:string, group_id:number, token:string, confirm?:string}) {
    const st = db.prepare(`INSERT INTO bots(name,group_id,token,confirm,is_active) VALUES(?,?,?,?,?)`);
    const info = st.run(input.name, input.group_id, input.token, input.confirm ?? '', 0);
    return info.lastInsertRowid;
  },
  setActive(id:number) {
    const tx = db.transaction((id:number)=>{
      db.exec(`UPDATE bots SET is_active=0`);
      db.prepare(`UPDATE bots SET is_active=1 WHERE id=?`).run(id);
    });
    tx(id);
  },
  remove(id:number) {
    db.prepare(`DELETE FROM bots WHERE id=?`).run(id);
  }
};

export const Subscribers = {
  upsert(user_id: number, consent: boolean) {
    db.prepare(`
      INSERT INTO subscribers(user_id, consent) VALUES(?,?)
      ON CONFLICT(user_id) DO UPDATE SET consent=excluded.consent
    `).run(user_id, consent ? 1 : 0);
  },
  list(onlyConsent: boolean) {
    if (onlyConsent) return db.prepare(`SELECT * FROM subscribers WHERE consent=1 ORDER BY id DESC`).all();
    return db.prepare(`SELECT * FROM subscribers ORDER BY id DESC`).all();
  }
};

export const Outbox = {
  enqueueMany(user_ids: number[], text: string, bot_id:number) {
    const st = db.prepare(`INSERT INTO outbox(user_id, text, status, bot_id) VALUES(?, ?, 'queued', ?)`);
    const tx = db.transaction((ids:number[]) => { ids.forEach(uid => st.run(uid, text, bot_id)); });
    tx(user_ids);
  },
  nextBatch(n: number) {
    return db.prepare(`SELECT * FROM outbox WHERE status='queued' ORDER BY id ASC LIMIT ?`).all(n);
  },
  markSent(id: number) {
    db.prepare(`UPDATE outbox SET status='sent', error=NULL WHERE id=?`).run(id);
  },
  markError(id: number, error: string) {
    db.prepare(`UPDATE outbox SET status='error', error=? WHERE id=?`).run(error, id);
  },
  stats() {
    return db.prepare(`SELECT status, COUNT(*) as c FROM outbox GROUP BY status`).all();
  }
};
