import type { NextApiRequest, NextApiResponse } from 'next';
import { getActiveVK } from '@/lib/vk';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  try {
    const { vk } = getActiveVK();
    const { peer_id, message }:{ peer_id:number, message:string } = req.body || {};
    if (!peer_id || !message) return res.status(400).json({ error: 'peer_id_and_message_required' });
    const resp = await vk.api.messages.send({
      peer_id, random_id: Date.now() + Math.floor(Math.random()*1e6), message
    });
    res.status(200).json({ ok: true, response: resp });
  } catch (e:any) {
    res.status(500).json({ error: 'dialogs_send_failed', detail: String(e?.message || e) });
  }
}
