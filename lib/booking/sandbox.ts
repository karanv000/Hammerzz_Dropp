import { createHash, randomUUID } from 'node:crypto';
import { partitionEvents } from '@/lib/content';
import type { BookingResult, BookingSelection } from '@/lib/contracts';
import { sandboxNight } from './options';

const keys = ['event', 'partySize', 'type', 'scenario', 'requestId'] as const;

export function parseSelection(input: unknown): BookingSelection | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return;
  const fields = input as Record<string, unknown>;
  if (Object.keys(fields).length !== keys.length || !keys.every(key => Object.hasOwn(fields, key))) return;

  const { event, partySize, type, scenario, requestId } = fields;
  if (typeof event !== 'string' || !/^[a-z0-9-]{1,100}$/.test(event)) return;
  if (typeof partySize !== 'number' || !Number.isInteger(partySize) || partySize < 1 || partySize > 12) return;
  if (type !== 'entry' && type !== 'table') return;
  if (scenario !== 'available' && scenario !== 'retry') return;
  if (typeof requestId !== 'string' || !/^[a-zA-Z0-9_-]{8,80}$/.test(requestId)) return;
  return { event, partySize, type, scenario, requestId };
}

function eligible(event: string) {
  return event === sandboxNight.value || partitionEvents().upcoming.some(item =>
    item.slug === event && !item.sample && (item.status === 'scheduled' || item.status === 'rescheduled')
  );
}

type Entry = {
  fingerprint: string;
  expiresAt: number;
  accepted?: Extract<BookingResult, { status: 'accepted' }>;
};

const entries = new Map<string, Entry>();
const ttl = 30 * 60 * 1000;
const maxEntries = 2048;

function digest(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

// This local, single-process fixture lives only for the preview server's lifetime.
export function submitSandbox(selection: BookingSelection): BookingResult {
  const now = Date.now();
  // Entries stay in first-insertion order, so only the expired prefix needs inspection.
  for (const [key, entry] of entries) {
    if (entry.expiresAt > now) break;
    entries.delete(key);
  }

  const { event, partySize, type, scenario, requestId } = selection;
  const key = digest(requestId);
  const fingerprint = digest(JSON.stringify([event, partySize, type, scenario]));
  let entry = entries.get(key);
  if (entry && entry.fingerprint !== fingerprint) {
    return { status: 'conflict', message: 'This request ID was used with different details. Start a new demo request.' };
  }
  if (entry?.accepted) return entry.accepted;
  if (!eligible(event)) {
    return { status: 'invalid', message: 'Choose an event currently listed in the reservation form.' };
  }
  if (!entry) {
    // Preserve idempotency for the full lifetime of every admitted key.
    if (entries.size >= maxEntries) {
      return { status: 'retry', message: 'The sandbox is busy. Try this request again later.' };
    }
    entry = { fingerprint, expiresAt: now + ttl };
    entries.set(key, entry);
    if (scenario === 'retry') {
      return { status: 'retry', message: 'The sandbox simulated a temporary interruption. Retry with the same details.' };
    }
  }
  const accepted = {
    status: 'accepted' as const,
    message: 'Sandbox request accepted',
    reference: 'DEMO-' + randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase(),
  };
  entry.accepted = accepted;
  return accepted;
}
