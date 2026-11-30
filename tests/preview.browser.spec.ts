import { expect, test, type Page } from '@playwright/test';

const detailPath = '/events/madmen-live-2026-12-06';
const publishedEvents = [
  { path: '/events/great-indian-bollywood-carnival-2026-12-04', title: 'The Great Indian Bollywood Carnival', start: '2026-12-04T22:00:00+05:30' },
  { path: detailPath, title: 'MADMEN Live', start: '2026-12-06T22:00:00+05:30' },
  { path: '/events/nye-2027-2026-12-31', title: 'NYE 2027 at D-DROPP', start: '2026-12-31T21:00:00+05:30' },
];
const paths = ['/', '/events', ...publishedEvents.map(event => event.path), '/visit', '/reservations'];

type SchemaNode = {
  '@id'?: string;
  '@context'?: string;
  '@type'?: string | string[];
  '@graph'?: SchemaNode[];
  name?: string;
  url?: string;
  startDate?: string;
  address?: { streetAddress: string; addressLocality: string; addressRegion: string; postalCode: string };
  location?: SchemaNode;
  mainEntity?: { '@type': string; name: string; acceptedAnswer: { '@type': string; text: string } }[];
};

async function schemaNodes(page: Page): Promise<SchemaNode[]> {
  const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
  const nodes: SchemaNode[] = [];
  function collect(node: SchemaNode | SchemaNode[]) {
    if (Array.isArray(node)) {
      node.forEach(collect);
    } else if (node['@graph']) {
      collect(node['@graph']);
    } else {
      nodes.push(node);
    }
  }
  scripts.forEach(script => collect(JSON.parse(script)));
  return nodes;
}

function withType(nodes: SchemaNode[], type: string) {
  return nodes.find(node => [node['@type']].flat().includes(type));
}

test.describe('server-rendered pages', () => {
  test.use({ javaScriptEnabled: false });

  test('every primary page has a unique title, one main heading and a local canonical', async ({ page }) => {
    const titles = new Set<string>();
    const canonicals = new Set<string>();
    for (const path of paths) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      const title = await page.title();
      expect(title.trim(), path).not.toBe('');
      titles.add(title);
      await expect(page.getByRole('main')).toHaveCount(1);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      const canonical = page.locator('head link[rel="canonical"]');
      await expect(canonical).toHaveCount(1);
      const href = new URL((await canonical.getAttribute('href'))!);
      canonicals.add(href.href);
      expect(['localhost', '127.0.0.1', '[::1]']).toContain(href.hostname);
      expect(href.pathname, path).toBe(path);
      const robots = await page.locator('head meta[name="robots"]').getAttribute('content');
      expect(robots).toMatch(/\bnoindex\b/i);
      expect(robots).toMatch(/\bnofollow\b/i);
      await schemaNodes(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path)
        .toBeLessThanOrEqual(1);
    }
    expect(titles.size).toBe(paths.length);
    expect(canonicals.size).toBe(paths.length);
  });

  test('each event references the visible venue and matches its published title, date and time', async ({ page }) => {
    await page.goto('/visit');
    const venue = withType(await schemaNodes(page), 'NightClub');
    const venueURL = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(venue).toMatchObject({
      '@context': 'https://schema.org', '@id': venueURL + '#nightclub', name: 'D-DROPP by Hammerzz',
      address: {
        '@type': 'PostalAddress', addressLocality: 'Vagator', addressRegion: 'Goa',
        addressCountry: 'IN', streetAddress: expect.any(String), postalCode: '403509',
      },
    });
    await expect(page.getByRole('heading', { name: venue!.name!, exact: true })).toBeVisible();
    const address = page.locator('main address');
    for (const field of ['streetAddress', 'addressLocality', 'addressRegion', 'postalCode'] as const) {
      await expect(address).toContainText(venue!.address![field]);
    }
    await expect(address).toContainText('India');

    for (const published of publishedEvents) {
      await page.goto(published.path);
      const event = withType(await schemaNodes(page), 'MusicEvent');
      const url = await page.locator('link[rel="canonical"]').getAttribute('href');
      expect(event).toMatchObject({
        '@context': 'https://schema.org', '@id': url + '#event',
        name: published.title, url, startDate: published.start,
        eventStatus: 'https://schema.org/EventScheduled',
        location: { '@type': 'NightClub', '@id': venue!['@id'], name: venue!.name, address: venue!.address },
      });
      const heading = await page.getByRole('heading', { level: 1 }).textContent();
      expect(heading?.trim().replace(/\.$/, '')).toBe(published.title);
      await expect(page.locator(`main time[datetime="${published.start}"]`)).toBeVisible();
      const localTime = published.start.includes('T21:') ? '9:00' : '10:00';
      await expect(page.locator('main')).toContainText(new RegExp(localTime + '\\s*pm IST', 'i'));
      if (published.path === detailPath) {
        expect(event).not.toHaveProperty('endDate');
        expect(event).not.toHaveProperty('offers');
      }
    }
  });

  test('FAQ structured data matches the questions and answers a keyboard visitor can open', async ({ page }) => {
    await page.goto('/');
    const nodes = await schemaNodes(page);
    const faqPage = withType(nodes, 'FAQPage');
    expect(faqPage?.['@context']).toBe('https://schema.org');
    const questions = faqPage?.mainEntity;
    expect(questions?.length).toBeGreaterThan(0);
    await expect(page.locator('details summary')).toHaveCount(questions!.length);
    for (const { '@type': type, name, acceptedAnswer } of questions!) {
      expect(type).toBe('Question');
      expect(acceptedAnswer['@type']).toBe('Answer');
      const disclosure = page.locator('details').filter({ has: page.locator('summary', { hasText: name }) });
      const summary = disclosure.locator('summary');
      await expect(summary).toHaveText(name);
      await summary.focus();
      if (!(await disclosure.evaluate(node => node.hasAttribute('open')))) await page.keyboard.press('Enter');
      await expect(disclosure.getByText(acceptedAnswer.text, { exact: true })).toBeVisible();
    }
  });

  test('initial HTML provides usable navigation and a booking form', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-motion="opening"]').getByRole('heading', { level: 1 })).toBeVisible();
    const lineup = page.locator('[data-motion="lineup"]');
    await expect(lineup.getByRole('heading', { level: 2 })).toBeVisible();
    await expect(lineup.locator('li a').first()).toBeVisible();
    await page.getByRole('link', { name: /explore the lineup/i }).first().click();
    await expect(page).toHaveURL(/\/events\/?$/);
    await page.locator(`main a[href="${detailPath}"]`).first().click();
    await expect(page).toHaveURL(new RegExp(detailPath + '$'));
    await page.goto('/reservations');
    const booking = page.getByRole('region', { name: 'Reservation form' });
    await expect(booking).toBeVisible();
    await booking.getByLabel('Event or date').selectOption('sandbox-night');
    await booking.getByLabel('Party size').selectOption('3');
    await booking.getByRole('radio', { name: 'Table' }).check();
    await booking.getByLabel('Demo scenario').selectOption('retry');
    await booking.getByRole('button', { name: 'Submit demo request' }).click();
    await expect(page.getByRole('heading', { name: 'Your request can be retried' })).toBeVisible();
    await page.getByRole('button', { name: 'Retry demo request' }).click();
    await expect(page.getByRole('heading', { name: 'Sandbox request accepted' })).toBeVisible();
    await expect(page.getByText('Demo reference')).toBeVisible();
  });
});

test('keyboard navigation exposes visible focus and reaches the main content', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const focus = page.locator(':focus');
  await expect(focus).toBeVisible();
  await expect(focus).toHaveAccessibleName(/skip/i);
  await page.keyboard.press('Enter');
  const target = await page.evaluate(() => {
    const active = document.activeElement;
    return !!active && (active.tagName === 'MAIN' || !!active.closest('main') || active.id === location.hash.slice(1) && !!active.id);
  });
  expect(target).toBe(true);
});

test('booking assistant reviews the selection and retries the same sandbox request', async ({ page }) => {
  await page.goto('/reservations');
  const chat = page.getByRole('region', { name: 'Booking assistant' });
  const advance = chat.getByRole('button', { name: 'Continue' });
  await chat.getByLabel('Event or date').selectOption('sandbox-night');
  await advance.click();
  await chat.getByLabel('Party size').selectOption('4');
  await advance.click();
  await chat.getByRole('radio', { name: 'Table' }).check();
  await advance.click();
  for (const selection of [/Sandbox night/, '4 guests', 'Table']) {
    await expect(chat.getByRole('definition').filter({ hasText: selection })).toBeVisible();
  }
  await chat.getByLabel('Demo scenario').selectOption('retry');
  const submit = async (label: string) => {
    const response = page.waitForResponse(reply =>
      new URL(reply.url()).pathname === '/api/booking' && reply.request().method() === 'POST',
    );
    await chat.getByRole('button', { name: label }).click();
    return response;
  };
  const rejected = await submit('Submit demo request');
  expect(rejected.status()).toBe(503);
  expect(rejected.request().postDataJSON()).toMatchObject({
    event: 'sandbox-night', partySize: 4, type: 'table', scenario: 'retry', requestId: expect.any(String),
  });
  await expect(chat.getByRole('heading', { name: 'Your request needs attention' })).toBeFocused();
  const accepted = await submit('Retry demo request');
  expect(accepted.status()).toBe(200);
  expect(accepted.request().postDataJSON()).toEqual(rejected.request().postDataJSON());
  const { reference } = await accepted.json();
  expect(reference).toMatch(/^DEMO-/);
  await expect(chat.getByRole('heading', { name: 'Sandbox request accepted' })).toBeFocused();
  await expect(chat.getByText(reference, { exact: true })).toBeVisible();
  await expect(chat.getByRole('button', { name: 'Submit demo request' })).toHaveCount(0);
});

test('reduced-motion visitors can read and navigate the full home page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: /explore the lineup/i }).first()).toBeVisible();
  await expect(page.locator('[data-motion="opening"] [data-motion-accent]')).toHaveCSS('transform', 'none');
  const lineup = page.locator('[data-motion="lineup"]');
  await lineup.scrollIntoViewIfNeeded();
  await expect(lineup).toHaveAttribute('data-in-view', 'true');
  await expect(lineup.getByRole('link').first()).toBeVisible();
  await expect.poll(async () => await page.evaluate(() => document.getAnimations().filter(animation => {
    const duration = animation.effect?.getComputedTiming().activeDuration;
    return animation.playState === 'running' && typeof duration === 'number' && duration > 250;
  }).length)).toBe(0);
});

test('enhanced pages fit the viewport and render without uncaught client errors', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const path of paths) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path)
      .toBeLessThanOrEqual(1);
    if (process.env.CAPTURE_PREVIEW_SCREENSHOTS === '1') {
      const name = path === '/' ? 'home' : path.replace(/^\//, '').replaceAll('/', '-');
      await testInfo.attach(name, {
        body: await page.screenshot({ fullPage: true, animations: 'disabled' }),
        contentType: 'image/png',
      });
    }
  }
  expect(errors).toEqual([]);
});
