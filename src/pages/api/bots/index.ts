import type { NextApiRequest, NextApiResponse } from 'next';
import { Bots } from '@/lib/db';
import { isAuthed } from '@/lib/auth';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!isAuthed(req)) return res.status(401).json({ error:'unauthorized' });
  if (req.method==='GET') return res.status(200).json({ items: Bots.list(), active: Bots.active() });
  if (req.method==='POST') {
    const { name, group_id, token, confirm } = req.body || {};
    if (!name || !group_id || !token) return res.status(400).json({ error:'invalid_body' });
    const id = Bots.create({ name:String(name), group_id:Number(group_id), token:String(token), confirm:String(confirm||'') });
    return res.status(200).json({ ok:true, id });
  }
  return res.status(405).json({ error:'method_not_allowed' });
}
