import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { chromium } from '@playwright/test';

const [origin] = process.argv.slice(2);
const request = (route, options = {}) => fetch(origin + route, { ...options, signal: AbortSignal.timeout(20000) });

for (const route of ['/', '/reservations', '/brand/ddropp-instagram.jpg']) {
  const response = await request(route);
  assert.equal(response.status, 200, route);
  assert.equal(response.headers.get('www-authenticate'), null);
  await response.body?.cancel();
}
const home = await request('/');
assert.equal(home.status, 200);
assert.match(home.headers.get('x-robots-tag') ?? '', /noindex/);
assert.match(await home.text(), /aria-labelledby="hero-heading"/);
const test = {
  event: 'sandbox-night', partySize: 4, type: 'table', scenario: 'retry', requestId: randomUUID(),
};
const submit = selection => request('/api/booking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(selection) });
assert.equal((await submit(test)).status, 503);
const accepted = await submit(test);
assert.equal(accepted.status, 200);
const first = await accepted.json();
assert.match(first.reference ?? '', /^DEMO-[0-9A-F]{12}$/);
assert.equal((await (await submit(test)).json()).reference, first.reference);
assert.equal((await submit({ ...test, partySize: 5 })).status, 409);
const form = await request('/api/booking', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ ...test, scenario: 'available', requestId: randomUUID() }) });
assert.equal(form.status, 200);
assert.match(await form.text(), /Sandbox request accepted/);

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const response = await page.goto(origin + '/');
  assert.equal(response?.status(), 200);
  await page.getByRole('heading', { level: 1, name: /Goa, turn it up/i }).waitFor();
  await page.getByRole('link', { name: 'Explore the lineup' }).click();
  await page.waitForURL('**/events');
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Reserve' }).click();
  await page.waitForURL('**/reservations');
  const chat = page.getByRole('region', { name: 'Booking assistant' });
  for (let step = 0; step < 3; step++) await chat.getByRole('button', { name: 'Continue' }).click();
  await chat.getByRole('button', { name: 'Submit demo request' }).click();
  await chat.getByRole('heading', { name: 'Sandbox request accepted' }).waitFor();
} finally { await browser.close(); }
console.log('Verified the preview opens without a login, page navigation works, booking chat and form work, and sandbox retry/conflict/duplicate handling is preserved.');
