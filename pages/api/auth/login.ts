import type { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';

const BodySchema = z.object({
  role: z.literal('admin').optional(),
  pin: z.string().min(1),
});

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const parsed = BodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid body' });
  }

  const { pin } = parsed.data;
  const adminPin = process.env.ADMIN_PIN ?? '';

  if (!adminPin) {
    return res.status(500).json({ error: 'Admin PIN not configured' });
  }

  if (adminPin === pin) {
    // HttpOnly cookie with role — Secure in production
    const isProduction = process.env.NODE_ENV === 'production';
    const cookieFlags = [
      'HttpOnly',
      'Path=/',
      'SameSite=Lax',
      isProduction ? 'Secure' : '',
    ].filter(Boolean).join('; ');

    res.setHeader('Set-Cookie', `role=admin; ${cookieFlags}`);
    return res.status(200).json({ message: 'Login successful' });
  }

  return res.status(401).json({ error: 'Invalid PIN' });
}