import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import type { BookingSelection } from '../lib/contracts';

const detailPath = '/events/madmen-live-2026-12-06';

test('preview pages refuse indexing, block crawlers and expose no sitemap URLs', async ({ request }) => {
  for (const path of ['/', '/events', detailPath, '/visit', '/reservations']) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const directive = response.headers()['x-robots-tag'];
    expect(directive, path).toMatch(/\bnoindex\b/i);
    expect(directive, path).toMatch(/\bnofollow\b/i);
  }
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  const body = await robots.text();
  expect(body).toMatch(/^User-agent:\s*\*\s*$/im);
  expect(body).toMatch(/^Disallow:\s*\/\s*$/im);
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  const xml = await sitemap.text();
  expect(xml).toMatch(/<urlset\b/);
  expect(xml).not.toMatch(/<loc\b/);
  expect((await request.get('/events/unknown-fixture-slug')).status()).toBe(404);
});

function selection(): BookingSelection {
  return {
    requestId: randomUUID(),
    event: 'sandbox-night',
    partySize: 2,
    type: 'entry',
    scenario: 'available',
  };
}

test('simultaneous duplicate sandbox requests share a reference and reject conflicting details', async ({ request }) => {
  const data = selection();
  const responses = await Promise.all([
    request.post('/api/booking', { data }),
    request.post('/api/booking', { data }),
  ]);
  const [first, duplicate] = await Promise.all(responses.map(response => response.json()));
  expect(first).toMatchObject({ status: 'accepted', reference: expect.any(String) });
  expect(first.reference.length).toBeGreaterThan(0);
  expect(duplicate).toMatchObject({ status: 'accepted', reference: first.reference });

  const conflicting = await request.post('/api/booking', { data: { ...data, partySize: 3 } });
  expect(conflicting.status()).toBe(409);
  expect((await conflicting.json()).status).toBe('conflict');
  const replay = await request.post('/api/booking', { data });
  expect((await replay.json()).reference).toBe(first.reference);
});

test('the sandbox retry scenario fails once and then returns a stable result', async ({ request }) => {
  const data = { ...selection(), scenario: 'retry' };
  const failed = await request.post('/api/booking', { data });
  expect(failed.status()).toBe(503);
  expect((await failed.json()).status).toBe('retry');
  const successful = await request.post('/api/booking', { data });
  expect(successful.status()).toBe(200);
  const result = await successful.json();
  expect(result).toMatchObject({ status: 'accepted', reference: expect.any(String) });
  const replay = await request.post('/api/booking', { data });
  expect((await replay.json()).reference).toBe(result.reference);
});

test('invalid event and party selections never receive a sandbox reference', async ({ request }) => {
  for (const invalid of [{ partySize: 0 }, { event: 'unknown-fixture-slug' }]) {
    const response = await request.post('/api/booking', { data: { ...selection(), ...invalid } });
    expect(response.status()).toBe(400);
    expect(await response.json()).toMatchObject({ status: 'invalid' });
  }
});
