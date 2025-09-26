import type { NextApiRequest, NextApiResponse } from 'next';
import { Outbox } from '@/lib/db';
import { isAuthed } from '@/lib/auth';
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!isAuthed(req)) return res.status(401).json({ error:'unauthorized' });
  try { return res.status(200).json(Outbox.stats()); }
  catch(e:any){ return res.status(500).json({ error:'internal_error', detail:String(e?.message||e) }); }
}
