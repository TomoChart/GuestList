import axios from 'axios';
import dayjs from 'dayjs';

import { Guest } from '../types/Guest';
import { airtableClient, AIRTABLE_TABLE_PATH } from './airtableClient';

export const Fields = {
  organization: 'Organization',
  guest: 'Guest name',
  guestSurname: 'Guest surname',
  email: 'email',
  company: 'Company_name',
  qrCode: 'QR kod',
  arrival: 'Arrival Confirmation',
  guestIn: 'Guest CheckIn',
  gift: 'Farewell gift',
  checkInTime: 'CheckIn Time',
} as const;

type AirtableFields = Record<string, unknown>;

interface AirtableRecord {
  id: string;
  fields: AirtableFields;
}

type AirtableUpdateFields = Record<string, boolean | string | null>;

const FIELD_ALIASES = {
  organization: [Fields.organization],
  guestName: [Fields.guest],
  guestSurname: [Fields.guestSurname],
  email: [Fields.email],
  company: [Fields.company],
  qrCode: [Fields.qrCode],
  arrivalConfirmation: [Fields.arrival, 'Arrival Confirmation '],
  checkInGuest: [Fields.guestIn],
  checkInTime: [Fields.checkInTime],
  giftReceived: [Fields.gift],
  giftReceivedTime: ['Farewell time'],
} as const;

interface AirtableErrorResponse {
  error?: {
    type?: string;
  };
}

function isUnknownFieldError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) {
    return false;
  }

  const errorType = (error.response?.data as AirtableErrorResponse | undefined)?.error?.type;
  return errorType === 'INVALID_REQUEST_UNKNOWN_FIELD_NAME';
}

function getFieldValue<T>(
  getter: (fields: AirtableFields, key: string) => T,
  fields: AirtableFields,
  aliases: readonly string[]
): T {
  for (const name of aliases) {
    const value = getter(fields, name);
    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }

  return getter(fields, aliases[0]);
}

function mapArrivalConfirmation(value: unknown): Guest['arrivalConfirmation'] {
  const rawValue = (() => {
    if (!value) {
      return '';
    }

    if (typeof value === 'string') {
      return value;
    }

    if (typeof value === 'object' && 'name' in value && typeof value.name === 'string') {
      return value.name;
    }

    return value.toString();
  })();

  const normalized = rawValue.trim().toUpperCase();

  if (normalized === 'YES' || normalized === 'DA') {
    return 'YES';
  }

  if (normalized === 'NO' || normalized === 'NE') {
    return 'NO';
  }

  return '';
}

function getStringField(fields: AirtableFields, key: string): string | undefined {
  const value = fields[key];
  return typeof value === 'string' ? value : undefined;
}

function getBooleanField(fields: AirtableFields, key: string): boolean {
  const value = fields[key];
  return typeof value === 'boolean' ? value : false;
}

function mapRecordToGuest(record: AirtableRecord): Guest {
  const fields = record.fields ?? {};

  return {
    id: record.id,
    organization: getFieldValue(getStringField, fields, FIELD_ALIASES.organization) ?? '',
    company: getFieldValue(getStringField, fields, FIELD_ALIASES.company) ?? '',
    guestName: getFieldValue(getStringField, fields, FIELD_ALIASES.guestName) ?? '',
    guestSurname: getFieldValue(getStringField, fields, FIELD_ALIASES.guestSurname) ?? '',
    email: getFieldValue(getStringField, fields, FIELD_ALIASES.email) ?? '',
    qrCode: getFieldValue(getStringField, fields, FIELD_ALIASES.qrCode) ?? '',
    arrivalConfirmation: mapArrivalConfirmation(
      FIELD_ALIASES.arrivalConfirmation.reduce<unknown | undefined>((current, alias) => {
        if (current !== undefined && current !== null && current !== '') {
          return current;
        }

        return fields[alias];
      }, undefined)
    ),
    checkInGuest: getBooleanField(fields, FIELD_ALIASES.checkInGuest[0]),
    checkInTime: getFieldValue(getStringField, fields, FIELD_ALIASES.checkInTime) ?? undefined,
    giftReceived: getBooleanField(fields, FIELD_ALIASES.giftReceived[0]),
    giftReceivedTime: getFieldValue(getStringField, fields, FIELD_ALIASES.giftReceivedTime) ?? undefined,
  };
}

async function fetchAllRecords(params: Record<string, string | number | undefined> = {}) {
  const records: AirtableRecord[] = [];
  let offset: string | undefined;

  do {
    const response = await airtableClient.get<{ records: AirtableRecord[]; offset?: string }>(
      AIRTABLE_TABLE_PATH,
      {
        params: {
          pageSize: 100,
          ...params,
          offset,
        },
      }
    );

    console.log('Airtable API Response:', response.data); // Log the API response

    records.push(...response.data.records);
    offset = response.data.offset;
  } while (offset);

  return records;
}

function includesInsensitive(value: string | undefined, search: string) {
  return (value ?? '').toLowerCase().includes(search.toLowerCase());
}

export async function getGuests({
  q,
}: {
  q?: string;
}): Promise<Guest[]> {
  const records = await fetchAllRecords();
  const guests = records.map(mapRecordToGuest);

  return guests.filter((guest) => {
    const matchesQuery = q
      ? [guest.guestName, guest.guestSurname, guest.organization, guest.company, guest.email, guest.qrCode].some(
          (value) => includesInsensitive(value, q)
        )
      : true;

    return matchesQuery;
  });
}

export async function checkInGuest({
  recordId,
  guestArrived,
}: {
  recordId: string;
  guestArrived: boolean;
}): Promise<Guest> {
  const checkInTimestamp = guestArrived ? dayjs().toISOString() : null;
  let lastUnknownFieldError: unknown;

  for (const guestField of FIELD_ALIASES.checkInGuest) {
    for (const timeField of FIELD_ALIASES.checkInTime) {
      const fields: AirtableUpdateFields = {
        [guestField]: guestArrived,
        [timeField]: checkInTimestamp,
      };

      try {
        const { data } = await airtableClient.patch<AirtableRecord>(
          `${AIRTABLE_TABLE_PATH}/${encodeURIComponent(recordId)}`,
          { fields },
          {
            headers: {
              'Content-Type': 'application/json',
            },
          }
        );

        return mapRecordToGuest(data);
      } catch (error) {
        if (isUnknownFieldError(error)) {
          lastUnknownFieldError = error;
          continue;
        }

        throw error;
      }
    }
  }

  throw lastUnknownFieldError ?? new Error('Failed to update guest check-in fields');
}

export async function toggleGift({ recordId, value }: { recordId: string; value: boolean }): Promise<Guest | undefined> {
  const giftTimestamp = value ? dayjs().toISOString() : null;
  let lastUnknownFieldError: unknown;

  for (const giftField of FIELD_ALIASES.giftReceived) {
    for (const giftTimeField of FIELD_ALIASES.giftReceivedTime) {
      const fields: AirtableUpdateFields = {
        [giftField]: value,
        [giftTimeField]: giftTimestamp,
      };

      try {
        const { data } = await airtableClient.patch<AirtableRecord>(
          `${AIRTABLE_TABLE_PATH}/${encodeURIComponent(recordId)}`,
          { fields },
          {
            headers: {
              'Content-Type': 'application/json',
            },
          }
        );

        return mapRecordToGuest(data);
      } catch (error) {
        if (isUnknownFieldError(error)) {
          lastUnknownFieldError = error;
          continue;
        }

        throw error;
      }
    }
  }

  if (lastUnknownFieldError) {
    throw lastUnknownFieldError;
  }

  return undefined;
}

function validateFieldAliases() {
  const requiredFields: (keyof typeof FIELD_ALIASES)[] = [
    'organization',
    'company',
    'guestName',
    'guestSurname',
    'email',
    'qrCode',
    'arrivalConfirmation',
    'checkInGuest',
    'checkInTime',
    'giftReceived',
    'giftReceivedTime',
  ];

  const missingFields = requiredFields.filter(
    (field) => !FIELD_ALIASES[field]
  );

  if (missingFields.length > 0) {
    throw new Error(`Missing required Airtable fields: ${missingFields.join(', ')}`);
  }
}

validateFieldAliases();