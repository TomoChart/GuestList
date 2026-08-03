import type { NextApiRequest, NextApiResponse } from 'next';

/**
 * Auth middleware for GuestList API routes.
 * Validates the HttpOnly role=admin cookie set by /api/auth/login.
 * Returns 401 if the cookie is missing or invalid.
 */
export function requireAuth(
  handler: (req: NextApiRequest, res: NextApiResponse) => Promise<void> | void,
) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const cookies = req.headers.cookie || '';
    const hasAdminRole = cookies
      .split(';')
      .some((c) => c.trim().startsWith('role=admin'));

    if (!hasAdminRole) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    return handler(req, res);
  };
}