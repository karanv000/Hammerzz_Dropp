import type { BookingResult } from '@/lib/contracts';
import { parseSelection, submitSandbox } from '@/lib/booking/sandbox';
import { formResponse } from '@/lib/booking/form-response';

export const runtime = 'nodejs';

const maxBytes = 4096;
const headers = { 'Cache-Control': 'no-store' };
const codes = { accepted: 200, invalid: 400, retry: 503, conflict: 409 } as const;

async function readBody(request: Request) {
  if (Number(request.headers.get('content-length')) > maxBytes) return;
  const reader = request.body?.getReader();
  if (!reader) return;
  const bytes = new Uint8Array(maxBytes);
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.length > maxBytes) {
        await reader.cancel();
        return;
      }
      bytes.set(value, size);
      size += value.length;
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, size));
  } finally {
    reader.releaseLock();
  }
}

function decodeForm(body: string) {
  const params = new URLSearchParams(body);
  const fields = Object.fromEntries(params);
  if (Array.from(params).length !== Object.keys(fields).length) return;
  const partySize = fields.partySize;
  if (!/^(?:[1-9]|1[0-2])$/.test(partySize)) return;
  return { ...fields, partySize: Number(partySize) };
}

function invalid(message: string): BookingResult {
  return { status: 'invalid', message };
}

export async function POST(request: Request) {
  const media = request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase();
  const isForm = media === 'application/x-www-form-urlencoded';
  const reject = (message: string, status: number) =>
    isForm ? formResponse(invalid(message), status) : Response.json(invalid(message), { status, headers });

  if (!isForm && media !== 'application/json') return reject('Send JSON or a URL-encoded reservation form.', 415);
  if (request.headers.get('sec-fetch-site') === 'cross-site') {
    return reject('Submit the form from the reservations page.', 403);
  }
  let data: unknown;
  try {
    const body = await readBody(request);
    if (body === undefined) return reject('The request body is missing or exceeds the sandbox size limit.', 400);
    data = isForm ? decodeForm(body) : JSON.parse(body);
  } catch {
    return reject('The sandbox could not read the request. Use the reservation form to try again.', 400);
  }
  const selection = parseSelection(data);
  if (!selection) return reject('Check the event, party size, reservation type and demo scenario, then try again.', 400);

  const result = submitSandbox(selection);
  return isForm
    ? formResponse(result, codes[result.status], selection)
    : Response.json(result, { status: codes[result.status], headers });
}
