import type { NextApiRequest, NextApiResponse } from 'next';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const cookies = req.headers.cookie;

  if (!cookies) {
    return res.status(200).json({ authorized: false });
  }

  const cookieHeader = Array.isArray(cookies) ? cookies.join('; ') : cookies;
  const roleCookie = cookieHeader
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith('role='));

  if (roleCookie) {
    const roleValue = roleCookie.split('=')[1];
    if (roleValue === 'admin') {
      return res.status(200).json({ authorized: true });
    }
  }

  return res.status(200).json({ authorized: false });
}