import type { NextApiRequest, NextApiResponse } from 'next';
import { Bots } from '@/lib/db';
import { isAuthed } from '@/lib/auth';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!isAuthed(req)) return res.status(401).json({ error:'unauthorized' });
  if (req.method==='POST') {
    const id = Number(req.body?.id);
    if (!id) return res.status(400).json({ error:'id_required' });
    Bots.setActive(id);
    return res.status(200).json({ ok:true, active: Bots.active() });
  }
  if (req.method==='GET') return res.status(200).json(Bots.active() || null);
  return res.status(405).json({ error:'method_not_allowed' });
}
