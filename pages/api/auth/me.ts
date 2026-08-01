import type { NextApiRequest, NextApiResponse } from 'next';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const cookies = req.headers.cookie || '';
  const hasRole = cookies.split(';').some((c) => c.trim().startsWith('role=admin'));

  if (hasRole) {
    return res.status(200).json({ ok: true, role: 'admin' });
  }

  return res.status(401).json({ error: 'Not authenticated' });
}