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

function watchHeroVideoRequests(page: Page) {
  const paths = new Set<string>();
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.endsWith('.mp4')) paths.add(path);
  });
  return paths;
}

async function expectHeroPoster(page: Page) {
  const poster = page.locator('section[aria-labelledby="hero-heading"] picture img');
  const cut = page.viewportSize()!.width <= 650 ? 'tall' : 'wide';
  await expect(poster).toBeVisible();
  await expect.poll(() => poster.evaluate((image: HTMLImageElement) =>
    image.naturalWidth > 0 ? new URL(image.currentSrc).pathname : ''
  )).toBe(`/club/hero-floor-${cut}-v2.webp`);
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
    const faq = page.locator('section[aria-labelledby="faq-title"]');
    await expect(faq.locator('details summary')).toHaveCount(questions!.length);
    for (const { '@type': type, name, acceptedAnswer } of questions!) {
      expect(type).toBe('Question');
      expect(acceptedAnswer['@type']).toBe('Answer');
      const disclosure = faq.locator('details').filter({ has: page.locator('summary', { hasText: name }) });
      const summary = disclosure.locator('summary');
      await expect(summary).toHaveText(name);
      await summary.focus();
      if (!(await disclosure.evaluate(node => node.hasAttribute('open')))) await page.keyboard.press('Enter');
      await expect(disclosure.getByText(acceptedAnswer.text, { exact: true })).toBeVisible();
    }
  });

  test('initial HTML provides usable navigation and a booking form', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: /Goa, turn it up/i })).toBeVisible();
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

  test('club media and booking paths are usable without JavaScript', async ({ page }) => {
    const videoRequests = watchHeroVideoRequests(page);
    await page.goto('/');
    await expectHeroPoster(page);
    const cut = page.viewportSize()!.width <= 650 ? 'tall' : 'wide';
    await expect.poll(() => [...videoRequests]).toEqual([`/club/hero-floor-${cut}-v2.mp4`]);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('#home-lineup')).toHaveCSS('font-family', /Unbounded/);
    expect(await page.evaluate(() => [...document.fonts].some(face => face.family.includes('Zalando Sans') && face.status === 'loaded'))).toBe(true);
    expect(await page.evaluate(() => [...document.fonts].some(face => face.family.includes('Unbounded') && face.status === 'loaded'))).toBe(true);
    await expect(page.locator('body')).toHaveCSS('font-family', /Zalando Sans Variable/);
    const hero = page.getByRole('region', { name: /Goa, turn it up/i });
    await expect(hero.getByText('Vagator, Goa', { exact: true })).toHaveCount(0);
    await expect(hero.getByText('Concept artwork', { exact: true })).toHaveCount(0);
    await expect(hero.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(hero.getByText('D-DROPP by Hammerzz', { exact: true })).toBeVisible();
    await expect(hero.getByText(/Bollywood nights and live DJ sets in Vagator, Goa/)).toBeVisible();
    const gold = 'rgb(213, 195, 138)';
    await expect(hero.locator('[data-film-wash]')).toHaveCSS('background-color', gold);
    await expect(hero.getByRole('link', { name: 'Explore the lineup' })).toHaveCSS('background-color', gold);
    await expect(page.getByRole('navigation').getByRole('link', { name: /reserve/i })).toHaveCSS('border-top-color', gold);
    const introPhoto = page.locator('[data-parallax-media="photo"] img');
    await introPhoto.scrollIntoViewIfNeeded();
    await expect(introPhoto).toBeVisible();
    await expect.poll(() => introPhoto.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await expect(page.locator('[data-scroll-shutter]').first()).toHaveCSS('opacity', '0');
    const logo = page.getByRole('banner').getByRole('link', { name: 'D-DROPP by Hammerzz home' }).locator('img');
    await expect(logo).toHaveAttribute('src', '/brand/ddropp-instagram.jpg');
    await expect(logo.locator('..')).toHaveCSS('mask-mode', 'luminance');
    await expect.poll(() => logo.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const gallery = page.getByRole('region', { name: 'Big sound. Good company.' });
    await expect(gallery.getByRole('img')).toHaveCount(3);
    for (const photo of await gallery.getByRole('img').all()) {
      await photo.scrollIntoViewIfNeeded();
      await expect.poll(() => photo.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
    await expect(gallery.getByRole('link', { name: 'Enlarge photo: On stage' })).toHaveAttribute('href', '/club/gold-decks.webp');
    const expandIcon = gallery.getByRole('link', { name: 'Enlarge photo: On stage' }).locator(':scope > span[aria-hidden="true"]');
    await expect(expandIcon).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(expandIcon).toHaveCSS('border-top-width', '0px');
    await expect(gallery.getByRole('link', { name: 'On the dance floor on Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/p/DgU8pbUGB7Q/');
    await expect(page.getByRole('link', { name: 'Get directions' })).toHaveAttribute('href', /Ozran%20Beach%20Road/);
    const whatsapp = page.getByRole('link', { name: 'Chat with us on WhatsApp', exact: true });
    await expect(whatsapp).toHaveCount(2);
    for (const link of await whatsapp.all()) await expect(link).toHaveAttribute('href', 'https://wa.me/919112227782');
    await expect(whatsapp.last()).toHaveCSS('position', 'fixed');
    await expect(whatsapp.last()).toHaveCSS('width', '50px');
    await expect(whatsapp.last()).toHaveCSS('height', '50px');
    await expect(whatsapp.last()).toHaveText('');
    await expect(whatsapp.last()).toHaveCSS('border-top-color', gold);
    await whatsapp.last().focus();
    await expect(whatsapp.last()).toBeFocused();
    await page.getByRole('link', { name: /preview a table request/i }).click();
    await expect(page).toHaveURL(/\/reservations\?type=table$/);
    const form = page.getByRole('region', { name: 'Reservation form' });
    await expect(form.getByRole('radio', { name: 'Table' })).toBeChecked();
    await expect(form.getByRole('button', { name: 'Submit demo request' })).toHaveCSS('background-color', gold);
  });

  test('Google reviews and published entry requirements are usable without JavaScript', async ({ page }) => {
    const venueListing = 'https://www.google.com/maps?cid=11620326536129209088';
    await page.goto('/');
    const reviews = page.getByRole('region', { name: 'What guests are saying' });
    await expect(reviews.getByRole('link', { name: 'Read reviews on Google' })).toHaveAttribute('href', venueListing);
    await expect(reviews.getByRole('article')).toHaveCount(3);
    await expect(reviews.getByText('4.7 / 5', { exact: true })).toBeVisible();
    await expect(reviews.locator('time')).toHaveAttribute('datetime', '2026-11-30');
    await expect(reviews.getByRole('link', { name: 'See the dance floor' })).toHaveAttribute('href', '#gallery-heading');
    await expect(reviews.getByText(/guest quote pending approval/i)).toBeVisible();
    await expect(reviews.locator('blockquote')).toHaveCount(0);
    expect(JSON.stringify(await schemaNodes(page))).not.toMatch(/AggregateRating|reviewRating/);
    await expect(page.getByRole('link', { name: 'Get directions' })).toHaveAttribute('href', /\/maps\/dir\/\?api=1&destination=.*Ozran%20Beach%20Road/);
    await page.goto('/visit');
    expect(withType(await schemaNodes(page), 'NightClub')).toMatchObject({ hasMap: venueListing });
    await expect(page.getByRole('link', { name: 'Read reviews on Google' })).toHaveAttribute('href', venueListing);
    const guide = page.getByRole('region', { name: 'Entry and arrival' });
    const carnival = guide.getByRole('link', { name: /Great Indian Bollywood Carnival/ });
    await expect(carnival).toContainText('21+');
    await expect(carnival).not.toContainText('ID required');
    await guide.getByRole('link', { name: /MADMEN Live/ }).click();
    await expect(page).toHaveURL(/madmen-live-2026-12-06#entry$/);
    const facts = page.locator('#entry');
    await expect(facts).toContainText('Required for entry');
    await expect(facts).toContainText('Aadhaar, PAN card, driving licence, passport');
  });
});

test('keyboard navigation begins at the wordmark and reaches the lineup', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('banner').getByRole('link', { name: 'D-DROPP by Hammerzz home' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Events' })).toBeFocused();
});

test('navigation island compacts on scroll without hiding its links', async ({ page }) => {
  await page.goto('/');
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-reduced-motion', value: 'no-preference' },
    { name: 'prefers-reduced-transparency', value: 'no-preference' },
    { name: 'forced-colors', value: 'none' },
  ] });
  const header = page.getByRole('banner');
  const island = header.locator('[data-nav-island]');
  const navigation = header.getByRole('navigation', { name: 'Main navigation' });
  const measure = () => island.evaluate(node => {
    const { top, left, right, width, height } = node.getBoundingClientRect();
    return { top, left, right, width, height };
  });
  const expectGlass = async () => {
    await expect(island).toHaveCSS('background-image', /linear-gradient\(.*rgba\([^)]*, 0\.\d+\)/);
    await expect(island).toHaveCSS('backdrop-filter', /blur\([1-9]\d*(?:\.\d+)?px\)/);
    expect(await island.evaluate(node => getComputedStyle(node, '::before').pointerEvents)).toBe('none');
  };
  const expanded = await measure();
  await expect(island).toHaveCSS('border-top-left-radius', '999px');
  await expectGlass();
  await expect(header).toHaveAttribute('data-nav-compact', 'false');
  await page.evaluate(() => window.scrollTo(0, 260));
  await expect(header).toHaveAttribute('data-nav-compact', 'true');
  await expect.poll(async () => (await measure()).height).toBeLessThan(expanded.height - 6);
  const compact = await measure();
  await expectGlass();
  expect(compact.width).toBeLessThan(expanded.width - 7);
  expect(compact.top).toBeCloseTo(expanded.top, 0);
  for (const name of ['Events', 'Visit', 'Reserve']) {
    const link = navigation.getByRole('link', { name });
    await expect(link).toBeInViewport();
    const box = (await link.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThan(compact.left);
    expect(box.x + box.width).toBeLessThan(compact.right);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(header).toHaveAttribute('data-nav-compact', 'false');
  const events = navigation.getByRole('link', { name: 'Events' });
  await events.click();
  await expect(events).toHaveAttribute('aria-current', 'page');
  await page.goto(detailPath);
  await expect(events).toHaveAttribute('aria-current', 'location');
});

test('navigation island uses opaque surfaces for reduced transparency and forced colors', async ({ page }) => {
  await page.goto('/');
  const island = page.locator('[data-nav-island]');
  const session = await page.context().newCDPSession(page);
  for (const [transparency, forcedColors] of [
    ['reduce', 'none'],
    ['no-preference', 'active'],
  ]) {
    await session.send('Emulation.setEmulatedMedia', { features: [
      { name: 'prefers-reduced-transparency', value: transparency },
      { name: 'forced-colors', value: forcedColors },
    ] });
    await expect(island).toHaveCSS('backdrop-filter', 'none');
    if (transparency === 'reduce') {
      await expect(island).toHaveCSS('background-image', /^linear-gradient\(.*rgb\(/);
      await expect(island).not.toHaveCSS('background-image', /rgba\(|transparent/);
    } else {
      await expect(island).toHaveCSS('background-image', 'none');
      await expect(island).toHaveCSS('background-color', /^rgb\(/);
    }
    expect(await island.evaluate(node => getComputedStyle(node, '::before').content)).toBe('none');
  }
});

test('navigation animates the rim without filling Reserve', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const device = await page.context().newCDPSession(page);
  await device.send('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-reduced-motion', value: 'no-preference' },
    { name: 'prefers-reduced-transparency', value: 'no-preference' },
    { name: 'forced-colors', value: 'none' },
  ] });
  const island = page.locator('[data-nav-island]');
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  const events = navigation.getByRole('link', { name: 'Events' });
  const reserve = navigation.getByRole('link', { name: 'Reserve' });
  const rim = (link: typeof reserve) => link.evaluate(node => {
    const style = getComputedStyle(node, '::after');
    return { opacity: style.opacity, animation: style.animationName, mask: style.maskComposite };
  });
  const noFill = async () => {
    await expect(reserve).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(reserve).toHaveCSS('background-image', 'none');
  };
  await expect(island).toHaveCSS('background-color', /^rgba\(16, 13, 17, 0\.8[78]\d*\)$/);
  await noFill();
  if (testInfo.project.name === 'desktop') {
    await events.hover();
    await expect.poll(async () => (await rim(events)).opacity).toBe('1');
    expect((await rim(events)).animation).toMatch(/nav-rim-sweep/);
    expect((await rim(events)).mask).toContain('exclude');
    await reserve.hover();
    await expect(page.locator('[data-pointer-halo]')).toHaveCSS('opacity', '0');
    await noFill();
  }
  await page.keyboard.press('Tab');
  await reserve.focus();
  await expect(reserve).toBeFocused();
  await expect.poll(async () => (await rim(reserve)).opacity).toBe('1');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect((await rim(reserve)).animation).toBe('none');
  await page.goto('/reservations');
  await expect(reserve).toHaveAttribute('aria-current', 'page');
  await noFill();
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
  const videoRequests = watchHeroVideoRequests(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: /explore the lineup/i }).first()).toBeVisible();
  await expect(page.locator('[data-motion="opening"] [data-motion-accent]')).toHaveCSS('transform', 'none');
  await expectHeroPoster(page);
  await expect(page.getByRole('button', { name: /(?:play|pause) hero video/i })).toHaveCount(0);
  await expect(page.locator('#hero-film')).toHaveJSProperty('currentSrc', '');
  expect([...videoRequests]).toEqual([]);
  for (const photo of await page.locator('[data-parallax-media]').all()) {
    await photo.scrollIntoViewIfNeeded();
    await expect(photo).toHaveCSS('transform', 'none');
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('animation-name', 'none');
  await expect(page.locator('[data-scroll-progress]')).toBeHidden();
  await expect(page.locator('[data-pointer-halo]')).toBeHidden();
  await expect(page.locator('[data-stage-effects]')).toBeHidden();
  for (const accent of await page.locator('[data-scroll-shutter], [data-scroll-rule]').all()) {
    await expect(accent).toBeHidden();
  }
  await expect(page.locator('[data-collage-tile]').first()).toHaveCSS('translate', 'none');
  await expect(page.locator('[data-nav-island]')).toHaveCSS('transition-duration', '0s');
  await expect(page.locator('html')).toHaveCSS('scrollbar-width', 'none');
  await page.keyboard.press('PageDown');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  const lineup = page.locator('[data-motion="lineup"]');
  await lineup.scrollIntoViewIfNeeded();
  await expect(lineup).toHaveAttribute('data-in-view', 'true');
  await expect(lineup.getByRole('link').first()).toBeVisible();
  await expect(lineup.locator('[data-ticket-entered]').first()).toHaveCSS('animation-name', 'none');
  const reviewCard = page.locator('[data-review-card]').first();
  await reviewCard.scrollIntoViewIfNeeded();
  await expect(reviewCard).toHaveCSS('animation-name', 'none');
  await expect.poll(async () => await page.evaluate(() => document.getAnimations().filter(animation => {
    const duration = animation.effect?.getComputedTiming().activeDuration;
    return animation.playState === 'running' && typeof duration === 'number' && duration > 250;
  }).length)).toBe(0);
});

test('the hero autoplays the matching cut inline without playback controls', async ({ page }) => {
  const videoRequests = watchHeroVideoRequests(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const film = page.locator('#hero-film');
  const cut = page.viewportSize()!.width <= 650 ? 'tall' : 'wide';
  const file = `/club/hero-floor-${cut}-v2.mp4`;
  await expect(film).toHaveJSProperty('muted', true);
  await expect(film).toHaveJSProperty('loop', true);
  await expect(film).toHaveJSProperty('playsInline', true);
  await expect(film).toHaveCSS('object-fit', 'cover');
  await expect.poll(() => film.evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(0);
  const metadata = await film.evaluate((video: HTMLVideoElement) => ({
    file: new URL(video.currentSrc).pathname,
    dimensions: [video.videoWidth, video.videoHeight],
  }));
  expect(metadata).toEqual({ file, dimensions: cut === 'wide' ? [1600, 900] : [864, 1536] });
  expect([...videoRequests]).toEqual([file]);

  await expect(film).toHaveJSProperty('autoplay', true);
  await expect(film).toHaveJSProperty('controls', false);
  await expect(page.getByRole('button', { name: /(?:play|pause) hero video/i })).toHaveCount(0);
});

test('hero gestures, scroll progress and gallery motion leave content visible', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(page.locator('[data-opening-step="actions"]')).toHaveCSS('animation-name', /opening-settle/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('opacity', '1');
  const progress = page.locator('[data-scroll-progress]');
  await expect.poll(() => progress.evaluate(node => node.getBoundingClientRect().width)).toBeLessThan(1);
  if (testInfo.project.name === 'desktop') {
    const lineupAction = page.getByRole('link', { name: 'Explore the lineup' });
    await lineupAction.hover();
    await expect.poll(() => lineupAction.evaluate(node => new DOMMatrix(getComputedStyle(node).transform).m42)).toBeLessThan(-2);
  }
  await page.evaluate(() => window.scrollTo(0, 300));
  await expect.poll(() => page.locator('[data-parallax-media="hero"]').evaluate(node => new DOMMatrix(getComputedStyle(node).transform).m42)).toBeGreaterThan(25);
  const introPhoto = page.locator('[data-parallax-media="photo"]');
  const scrollPhotoTo = (viewportFraction: number) => introPhoto.evaluate((node, at) => {
    const frame = node.parentElement!;
    window.scrollTo(0, frame.getBoundingClientRect().top + window.scrollY - window.innerHeight * at);
  }, viewportFraction);
  const photoShift = () => introPhoto.evaluate(node => new DOMMatrix(getComputedStyle(node).transform).m42);
  await scrollPhotoTo(0.85);
  await expect.poll(photoShift).toBeLessThan(-5);
  const earlier = await photoShift();
  await scrollPhotoTo(0.34);
  await expect.poll(photoShift).toBeGreaterThan(earlier + 12);
  const gallery = page.getByRole('region', { name: 'Big sound. Good company.' }).locator('[data-motion="section"]');
  await gallery.scrollIntoViewIfNeeded();
  await expect(gallery).toHaveAttribute('data-in-view', 'true');
  await expect(gallery.locator('[data-reveal-item]').first()).toHaveCSS('animation-name', /content-settle/);
  await expect.poll(() => progress.evaluate(node => node.getBoundingClientRect().width)).toBeGreaterThan(10);
  const reviewCard = page.locator('[data-review-card]').first();
  await reviewCard.scrollIntoViewIfNeeded();
  await expect(reviewCard).toHaveCSS('animation-name', /content-settle/);
  if (testInfo.project.name === 'desktop') {
    const panel = reviewCard.locator(':scope > div');
    await panel.hover();
    await expect.poll(() => panel.evaluate(node => new DOMMatrix(getComputedStyle(node).transform).m42)).toBeLessThan(-4);
  }
});

test('the stage responds to the active pointer without moving the page', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const effects = page.locator('[data-stage-effects]');
  const halo = page.locator('[data-pointer-halo]');
  // Wait for the pointer handlers, not just the server-rendered decoration.
  await expect(effects).toHaveAttribute('data-lit', 'false');
  await expect(halo).toHaveAttribute('data-visible', 'false');
  if (testInfo.project.name === 'desktop') {
    const spot = page.locator('[data-stage-spotlight]');
    const coordinate = (target: typeof spot) => target.evaluate(node => new DOMMatrix(getComputedStyle(node).transform).m41);
    await page.mouse.move(220, 200);
    await expect(halo).toHaveAttribute('data-visible', 'true');
    await expect(effects).toHaveAttribute('data-lit', 'true');
    await expect.poll(() => coordinate(spot)).toBeCloseTo(220, 0);
    await page.mouse.move(880, 310, { steps: 7 });
    await expect.poll(() => coordinate(halo)).toBeCloseTo(880, 0);
    await expect.poll(() => coordinate(spot)).toBeCloseTo(880, 0);
    await expect.poll(() => effects.evaluate(node => parseFloat(node.parentElement!.style.getPropertyValue('--rig-pan-x')))).toBeGreaterThan(2);
    await page.getByRole('link', { name: 'Explore the lineup' }).hover();
    await expect(halo).toHaveAttribute('data-pointer-mode', 'action');
  } else {
    await expect(halo).toBeHidden();
    const pulse = page.locator('[data-stage-pulse]');
    await page.touchscreen.tap(190, 260);
    await expect.poll(() => pulse.evaluate(node => node.style.top)).toBe('260px');
    await page.touchscreen.tap(205, 195);
    await expect.poll(() => pulse.evaluate(node => node.style.top)).toBe('195px');
  }
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('scroll opens the photo shutter, cues visible tickets and draws the review rule', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const frame = page.locator('[data-shutter-frame]').first();
  const shutter = frame.locator('[data-scroll-shutter]');
  const first = page.locator('[data-motion="lineup"] [data-ticket-entered]').first();
  await expect(first).toHaveAttribute('data-ticket-entered', 'false');
  const position = (target: ReturnType<typeof page.locator>, fraction: number) => target.evaluate((node, at) => {
    window.scrollTo(0, node.getBoundingClientRect().top + window.scrollY - window.innerHeight * at);
  }, fraction);
  const scale = (target: ReturnType<typeof page.locator>) => target.evaluate(node => new DOMMatrix(getComputedStyle(node).transform).a);
  await position(frame, .87);
  await expect.poll(() => scale(shutter)).toBeGreaterThan(.35);
  await expect(shutter).toHaveCSS('opacity', '0.96');
  await position(frame, .43);
  await expect.poll(() => scale(shutter)).toBeLessThan(.03);
  await position(frame, .87);
  await expect.poll(() => scale(shutter)).toBeGreaterThan(.35);

  await position(first, .75);
  await expect(first).toHaveAttribute('data-ticket-entered', 'true');
  await expect(first).toHaveCSS('animation-name', /ticket-entrance/);

  const rule = page.locator('[data-scroll-rule]');
  await position(rule, .7);
  await expect.poll(() => scale(rule)).toBeLessThan(.34);
  await position(rule, .35);
  await expect.poll(() => scale(rule)).toBeGreaterThan(.73);
});

test('the dance floor collage floats in opposing directions while its headline stays readable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const gallery = page.getByRole('region', { name: 'Big sound. Good company.' });
  const collage = gallery.locator('[data-collage-scene]');
  const left = collage.locator('[data-collage-tile="0"]');
  const lower = collage.locator('[data-collage-tile="1"]');
  const offset = (tile: ReturnType<typeof page.locator>) => tile.evaluate(node => parseFloat(getComputedStyle(node).translate.split(' ')[1]));
  const position = (fraction: number) => collage.evaluate((node, at) => {
    window.scrollTo(0, node.getBoundingClientRect().top + scrollY - innerHeight * at);
  }, fraction);
  await expect(gallery.locator('[data-collage-tile]')).toHaveCount(3);
  await position(.88);
  const first = await offset(left);
  const second = await offset(lower);
  await position(.18);
  await expect.poll(async () => Math.abs(await offset(left) - first)).toBeGreaterThan(6);
  await expect.poll(async () => Math.abs(await offset(lower) - second)).toBeGreaterThan(6);
  expect((await offset(left) - first) * (await offset(lower) - second)).toBeLessThan(0);
  await expect(gallery.getByRole('heading', { name: 'Big sound. Good company.' })).toBeVisible();
});

test('selected gallery photo grows from its thumbnail into the viewer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const thumbnail = page.getByRole('link', { name: 'Enlarge photo: On stage' });
  await thumbnail.scrollIntoViewIfNeeded();
  const travel = page.evaluate(() => new Promise<{ sourceWidth: number; peakWidth: number }>(resolve => {
    let sourceWidth = 0;
    let peakWidth = 0;
    const deadline = performance.now() + 6000;
    function sample() {
      const photo = document.querySelector<HTMLElement>('[data-traveling-photo]');
      if (photo) {
        sourceWidth ||= Number.parseFloat(photo.style.width);
        peakWidth = Math.max(peakWidth, photo.getBoundingClientRect().width);
      }
      if ((!photo && sourceWidth > 0) || performance.now() > deadline) resolve({ sourceWidth, peakWidth });
      else requestAnimationFrame(sample);
    }
    sample();
  }));
  await thumbnail.click();
  const { sourceWidth, peakWidth } = await travel;
  expect(sourceWidth).toBeGreaterThan(0);
  expect(peakWidth).toBeGreaterThan(sourceWidth + 5);
  await expect(page.getByRole('dialog').getByRole('img')).toHaveAttribute('src', '/club/gold-decks.webp');
});

test('photo viewer supports keyboard navigation and returns focus on close', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const opener = page.getByRole('link', { name: 'Enlarge photo: On stage' });
  await opener.focus();
  await page.keyboard.press('Enter');
  const viewer = page.getByRole('dialog', { name: 'Dance floor photos' });
  await expect(viewer).toBeVisible();
  await expect(viewer.locator('[data-traveling-photo]')).toHaveCount(0);
  await expect(viewer.getByRole('button', { name: 'Close' })).toBeFocused();
  await expect(viewer.getByRole('img')).toHaveAttribute('src', '/club/gold-decks.webp');
  await viewer.getByRole('button', { name: 'Next' }).click();
  await expect(viewer.getByRole('img')).toHaveAttribute('src', '/club/dance-floor.webp');
  await expect(viewer.getByRole('img').locator('..')).toHaveCSS('transform', 'none');
  await page.keyboard.press('ArrowLeft');
  await expect(viewer.getByRole('img')).toHaveAttribute('src', '/club/gold-decks.webp');
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await expect(opener).toBeFocused();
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
      await page.screenshot({ path: testInfo.outputPath(name + '.png'), fullPage: true, animations: 'disabled' });
    }
  }
  expect(errors).toEqual([]);
});
