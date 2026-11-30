import { expect, test, type Page } from '@playwright/test';

const detailPath = '/events/madmen-live-2026-12-06';
const paths = ['/', '/events', detailPath, '/visit', '/reservations'];

type SchemaNode = {
  '@type'?: string | string[];
  '@graph'?: SchemaNode[];
  name?: string;
  url?: string;
  startDate?: string;
  mainEntity?: { name: string; acceptedAnswer: { text: string } }[];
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
  });

  test('event markup describes the visible title and published start, including its UTC offset', async ({ page }) => {
    await page.goto(detailPath);
    const event = withType(await schemaNodes(page), 'MusicEvent');
    expect(event).toBeDefined();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(event!.name!, { ignoreCase: true });
    expect(event!.startDate).toBe('2026-12-06T22:00:00+05:30');
    const times = await page.locator('main time[datetime]').evaluateAll(nodes => nodes.map(node => node.getAttribute('datetime')));
    expect(times).toContain(event!.startDate);
    if (event!.url) expect(new URL(event!.url).pathname).toBe(detailPath);
  });

  test('FAQ structured data matches the questions and answers a keyboard visitor can open', async ({ page }) => {
    await page.goto('/visit');
    const nodes = await schemaNodes(page);
    expect(withType(nodes, 'NightClub')).toBeDefined();
    const questions = withType(nodes, 'FAQPage')?.mainEntity;
    expect(questions?.length).toBeGreaterThan(0);
    for (const { name, acceptedAnswer } of questions!) {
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
    await page.getByRole('link', { name: /explore the lineup/i }).first().click();
    await expect(page).toHaveURL(/\/events\/?$/);
    await page.locator(`main a[href="${detailPath}"]`).first().click();
    await expect(page).toHaveURL(new RegExp(detailPath + '$'));
    await page.goto('/reservations');
    const booking = page.locator('form').filter({ has: page.locator('[name="event"]') });
    await expect(booking).toBeVisible();
    const eventControl = booking.locator('select[name="event"]');
    await eventControl.selectOption('sandbox-night');
    await booking.locator('[type="submit"]').click();
    await expect(page.getByText(/(?:sandbox|demo).*(?:reference|confirmed)|(?:reference|confirmed).*(?:sandbox|demo)/i).first())
      .toBeVisible();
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

test('reduced-motion visitors can read and navigate the full home page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: /explore the lineup/i }).first()).toBeVisible();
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
