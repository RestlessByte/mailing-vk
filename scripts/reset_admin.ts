import { db } from '@/lib/db';
db.exec("DELETE FROM settings WHERE key IN ('admin_salt','admin_hash');");
console.log('Admin password cleared. Next login will set a new one.');
