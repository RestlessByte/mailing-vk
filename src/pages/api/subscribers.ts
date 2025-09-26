import type { NextApiRequest, NextApiResponse } from 'next';
import { Subscribers } from '@/lib/db';
import { isAuthed } from '@/lib/auth';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!isAuthed(req)) return res.status(401).json({ error:'unauthorized' });
  try {
    const only = String(req.query.only || '1') === '1';
    const list = Subscribers.list(only);
    return res.status(200).json(list);
  } catch (e:any) {
    return res.status(500).json({ error: 'internal_error', detail: String(e?.message || e) });
  }
}
