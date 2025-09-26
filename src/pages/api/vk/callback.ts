import type { NextApiRequest, NextApiResponse } from 'next';
import { Subscribers } from '@/lib/db';
import { Bots } from '@/lib/db';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const type = (req.body && (req.body as any).type) || '';
    const secret = (req.body && (req.body as any).secret) || '';
    const active = Bots.active();
    const needSecret = (process.env.VK_CALLBACK_SECRET||'').length>0;

    if (type !== 'confirmation' && needSecret && secret !== process.env.VK_CALLBACK_SECRET) {
      return res.status(403).json({ error:'forbidden' });
    }
    if (type === 'confirmation') {
      return res.send(active?.confirm || process.env.VK_CALLBACK_CONFIRM || '');
    }
    if (type === 'message_allow') {
      const uid = Number((req.body as any)?.object?.user_id);
      if (uid) Subscribers.upsert(uid, true);
      return res.send('ok');
    }
    if (type === 'message_deny') {
      const uid = Number((req.body as any)?.object?.user_id);
      if (uid) Subscribers.upsert(uid, false);
      return res.send('ok');
    }
    if (type === 'message_new') {
      const msg = (req.body as any)?.object?.message;
      const uid = Number(msg?.from_id);
      if (uid) Subscribers.upsert(uid, true);
      return res.send('ok');
    }
    return res.send('ok');
  } catch (e:any) {
    return res.status(500).json({ error:'internal_error', detail:String(e?.message||e) });
  }
}
