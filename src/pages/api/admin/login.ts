import type { NextApiRequest, NextApiResponse } from 'next';
import { isAuthed, setAdminCookie, clearAdminCookie, verifyPassword } from '@/lib/auth';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET')  return res.status(200).json({ authed: isAuthed(req) });

  if (req.method === 'POST') {
    const password = String((req.body||{}).password||'');
    if (!password) return res.status(400).json({ error:'missing_password' });
    if (!verifyPassword(password)) return res.status(401).json({ error:'unauthorized' });
    setAdminCookie(res);
    return res.status(200).json({ ok:true });
  }

  if (req.method === 'DELETE') {
    clearAdminCookie(res);
    return res.status(200).json({ ok:true });
  }

  return res.status(405).json({ error:'method_not_allowed' });
}
