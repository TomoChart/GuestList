import type { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';
import { Fields as F, getGuests } from '../../lib/airtable';
import { airtableClient, AIRTABLE_TABLE_PATH } from '../../lib/airtableClient';
import { requireAuth } from '../../lib/auth';

const CreateBody = z.object({
  organization: z.string().optional(),
  company: z.string().optional(),
  guest: z.string().min(1),
  guestSurname: z.string().min(1),
  email: z.string().optional(),
  qrCode: z.string().optional(),
});

async function createAirtableRecord(fields: Record<string, unknown>) {
  const { data } = await airtableClient.post<{
    records: { id: string; fields: Record<string, unknown> }[];
  }>(
    AIRTABLE_TABLE_PATH,
    {
      records: [{ fields }],
      typecast: true,
    },
    {
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );

  return data.records?.[0];
}

// === GET: fetch guests from Airtable ===
async function handleGet(req: NextApiRequest, res: NextApiResponse) {
  try {
    const guests = await getGuests({});
    return res.status(200).json(guests);
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('[guests:GET] ', msg);
    return res.status(500).json({ error: 'Failed to fetch guests', message: msg });
  }
}

export default requireAuth(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    return handleGet(req, res);
  }

  if (req.method === 'POST') {
    try {
      const body = CreateBody.parse(req.body);

      // ✅ Šaljemo SAMO “sigurna” polja (bez single-select vrijednosti poput Arrival Confirmation)
      const fields: Record<string, unknown> = {
        [F.organization]: body.organization ?? '',
        [F.company]: body.company ?? '',
        [F.guest]: body.guest,
        [F.guestSurname]: body.guestSurname,
        [F.email]: body.email ?? '',
        [F.qrCode]: body.qrCode ?? '',
        // ne šaljemo checkboxe: prazno = false u Airtableu
        // ne šaljemo "Arrival Confirmation" (single select može odbiti nepostojeću opciju)
      };

      const created = await createAirtableRecord(fields);
      return res.status(201).json({ ok: true, id: created.id, fields: created.fields });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error('[guests:POST] ', msg);
      return res.status(500).json({ error: 'Airtable create failed', message: msg });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method Not Allowed' });
});