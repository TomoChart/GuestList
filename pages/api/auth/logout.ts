import type { NextApiRequest, NextApiResponse } from 'next';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // Clear the role cookie
  res.setHeader('Set-Cookie', 'role=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
  return res.status(200).json({ ok: true });
}