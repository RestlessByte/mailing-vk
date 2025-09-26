import type { NextApiRequest, NextApiResponse } from 'next';
import { Subscribers, Outbox, Bots } from '@/lib/db';
import { isAuthed } from '@/lib/auth';

type Body = { text:string; target?:'active'|'all'|'selected'; botIds?:number[] };

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!isAuthed(req)) return res.status(401).json({ error:'unauthorized' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });

  const b = (req.body||{}) as Body;
  const text = String(b.text||'').trim();
  if (!text) return res.status(400).json({ error:'invalid_body', detail:'empty text' });

  const users = Subscribers.list(true).map(s=>s.user_id);
  if (users.length===0) return res.status(400).json({ error:'no_subscribers', detail:'no opt-in subscribers' });

  const target = b.target || 'active';
  let botIds:number[] = [];
  if (target==='all') botIds = (Bots.list() as any[]).map(b=>b.id);
  else if (target==='selected') botIds = (Array.isArray(b.botIds)? b.botIds:[]).map(Number).filter(Boolean);
  else {
    const a = Bots.active(); if (!a) return res.status(400).json({ error:'no_active_bot' });
    botIds = [a.id];
  }
  if (botIds.length===0) return res.status(400).json({ error:'no_target_bots' });

  botIds.forEach(id => Outbox.enqueueMany(users, text, id));
  return res.status(200).json({ queued: users.length * botIds.length, botIds });
}
