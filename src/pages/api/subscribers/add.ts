import type { NextApiRequest, NextApiResponse } from 'next';
import { Subscribers } from '@/lib/db';
import { isAuthed } from '@/lib/auth';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!isAuthed(req)) return res.status(401).json({ error:'unauthorized' });
  if (req.method !== 'POST') return res.status(405).json({ error:'method_not_allowed' });

  const user_id = Number((req.body||{}).user_id);
  if (!user_id || !Number.isFinite(user_id)) return res.status(400).json({ error:'user_id_required' });

  try {
    Subscribers.upsert(user_id, true);
    return res.status(200).json({ ok:true, user_id });
  } catch (e:any) {
    return res.status(500).json({ error:'add_failed', detail:String(e?.message||e) });
  }
}
