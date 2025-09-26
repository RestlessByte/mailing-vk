import type { NextApiRequest, NextApiResponse } from 'next';
import { Outbox } from '@/lib/db';
import { sendMessageWithBot } from '@/lib/vk';
import { isAuthed } from '@/lib/auth';

const RATE_PER_SEC = 10, BATCH_SIZE = 50;
const delay = (ms:number)=>new Promise(r=>setTimeout(r,ms));

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!isAuthed(req)) return res.status(401).json({ error:'unauthorized' });
  let sent=0, failed=0;
  while (true) {
    const batch = Outbox.nextBatch(BATCH_SIZE);
    if (batch.length===0) break;
    for (let i=0;i<batch.length;i++){
      const job = batch[i] as any;
      try {
        const botId = Number(job.bot_id);
        if (!botId) throw new Error("job missing bot_id");
        await sendMessageWithBot(botId, Number(job.user_id), String(job.text));
        Outbox.markSent(job.id); sent++;
      } catch (e:any) {
        Outbox.markError(job.id, String(e?.message || e)); failed++;
      }
      if ((i+1)%RATE_PER_SEC===0) await delay(1000);
    }
  }
  return res.status(200).json({ sent, failed });
}
