import type { NextApiRequest, NextApiResponse } from 'next';
import crypto from 'node:crypto';
import { db } from './db';

function getSetting(key: string): string | null {
  const row = db.prepare("SELECT value FROM settings WHERE key=?").get(key) as any;
  return row?.value ?? null;
}
function setSetting(key: string, value: string) {
  db.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(key, value);
}

function getAdminCreds(): {salt: string, hash: string} | null {
  const salt = getSetting('admin_salt');
  const hash = getSetting('admin_hash');
  if (!salt || !hash) return null;
  return { salt, hash };
}

function hashPassword(pw: string, salt: string): string {
  const iter = 100_000, keylen = 32, digest = 'sha256';
  return crypto.pbkdf2Sync(pw, salt, iter, keylen, digest).toString('hex');
}

function setNewPassword(password: string) {
  if (!password || password.length < 4) throw new Error('password_too_short');
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(password, salt);
  setSetting('admin_salt', salt);
  setSetting('admin_hash', hash);
}

/** Если пароля ещё нет — создаём его из введённого и пускаем */
export function verifyPassword(password: string): boolean {
  const creds = getAdminCreds();
  if (!creds) { setNewPassword(password); return true; }
  const calc = hashPassword(password, creds.salt);
  return crypto.timingSafeEqual(Buffer.from(calc, 'hex'), Buffer.from(creds.hash, 'hex'));
}

/** Cookie админа на 7 дней */
const COOKIE_NAME = 'ras_admin';
const COOKIE_VALUE = '1';
const COOKIE = `${COOKIE_NAME}=${COOKIE_VALUE}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800`;

export function setAdminCookie(res: NextApiResponse) {
  res.setHeader('Set-Cookie', COOKIE);
}
export function clearAdminCookie(res: NextApiResponse) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}
export function isAuthed(req: NextApiRequest): boolean {
  const c = req.headers.cookie || '';
  return c.split(';').some(p => p.trim() === `${COOKIE_NAME}=${COOKIE_VALUE}`);
}
