import { NextApiRequest, NextApiResponse } from 'next';
import { getGuests } from '../../lib/airtable';
import { requireAuth } from '../../lib/auth';

export default requireAuth(async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const stats = await getGuests({}); // Adjust parameters as needed
    res.status(200).json(stats);
  } catch (error) {
    console.error('Error fetching stats:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ error: 'Failed to fetch stats', details: errorMessage });
  }
});