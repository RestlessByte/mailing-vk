import type { NextApiRequest, NextApiResponse } from 'next';
import { getActiveVK } from '@/lib/vk';

async function hydrateTitles(vk:any, items: any[]) {
  const userIds: number[] = [];
  for (const it of items) {
    const peer = it?.conversation?.peer;
    if (!peer) continue;
    const pid = Number(peer.id);
    if (pid > 0 && pid < 2_000_000_000) userIds.push(pid);
  }
  const uniq = [...new Set(userIds)];
  const users = uniq.length
    ? await vk.api.users.get({ user_ids: uniq.join(','), fields: ['screen_name'] })
    : [];
  const map = new Map<number, string>();
  for (const u of users) map.set(Number(u.id), `${u.first_name} ${u.last_name}`);
  for (const it of items) {
    const pid = Number(it?.conversation?.peer?.id);
    if (pid > 0 && pid < 2_000_000_000 && map.has(pid)) {
      it._title = map.get(pid); it._peerType = 'user';
    } else if (pid >= 2_000_000_000) {
      it._title = it?.conversation?.chat_settings?.title || `Беседа ${pid - 2_000_000_000}`;
      it._peerType = 'chat';
    } else { it._title = `Peer ${pid}`; it._peerType = 'unknown'; }
  }
  return items;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const { vk } = getActiveVK();
    const count = Math.min(Number(req.query.count ?? 30), 200);
    const offset = Math.max(Number(req.query.offset ?? 0), 0);
    const conv = await vk.api.messages.getConversations({ count, offset, filter: 'all', extended: 1 });
    const items = await hydrateTitles(vk, conv.items || []);
    res.status(200).json({
      count: conv.count || 0,
      items: items.map((it: any) => ({
        peer_id: it?.conversation?.peer?.id,
        in_read: it?.conversation?.in_read,
        out_read: it?.conversation?.out_read,
        unread_count: it?.conversation?.unread_count || 0,
        last_message: it?.last_message?.text || '',
        last_date: it?.last_message?.date ? it.last_message.date * 1000 : null,
        title: it?._title || '—',
        peer_type: it?._peerType || 'unknown'
      }))
    });
  } catch (e: any) {
    res.status(500).json({ error: 'dialogs_conversations_failed', detail: String(e?.message || e) });
  }
}
