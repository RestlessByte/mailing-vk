import { db } from "@/lib/db";
const cols = db.prepare("PRAGMA table_info(outbox)").all() as any[];
const has = cols.some((c:any)=> String(c.name) === "bot_id");
if (!has) {
  db.exec("ALTER TABLE outbox ADD COLUMN bot_id INTEGER DEFAULT NULL");
  // существующим queued отправкам проставим активного бота
  const row = db.prepare("SELECT id FROM bots WHERE is_active=1 ORDER BY id DESC LIMIT 1").get() as any;
  if (row?.id) db.prepare("UPDATE outbox SET bot_id=? WHERE bot_id IS NULL").run(row.id);
}
console.log("outbox.bot_id ok");
