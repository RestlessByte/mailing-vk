import type { NextApiRequest, NextApiResponse } from 'next';
import { getActiveVK } from '@/lib/vk';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const { vk } = getActiveVK();
    const peer_id = Number(req.query.peer_id);
    if (!peer_id) return res.status(400).json({ error: 'peer_id_required' });
    const count = Math.min(Number(req.query.count ?? 50), 200);
    const offset = Math.max(Number(req.query.offset ?? 0), 0);
    const hist = await vk.api.messages.getHistory({ peer_id, count, offset, rev: 0 });
    const normalize = (m: any) => ({
      id: m.id, from_id: m.from_id, peer_id: m.peer_id,
      text: m.text || '', date: m.date ? m.date * 1000 : null,
      out: m.out, attachments: m.attachments || []
    });
    res.status(200).json({ count: hist.count || 0, items: (hist.items || []).map(normalize) });
  } catch (e:any) {
    res.status(500).json({ error: 'dialogs_history_failed', detail: String(e?.message || e) });
  }
}
