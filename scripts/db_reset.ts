import { db } from "@/lib/db";
db.exec("DELETE FROM subscribers;");
db.exec("DELETE FROM outbox;");
console.log("DB cleared: subscribers + outbox");
