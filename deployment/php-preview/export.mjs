import { cp, mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';

const output = resolve(process.argv[2] ?? 'review/php-preview');
const origin = 'http://127.0.0.1:3000';
const content = join(output, 'ddropp-private-content');
const pages = {};
const reservations = {};

async function load(path) {
  const response = await fetch(origin + path, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw Error(`${path} returned ${response.status}`);
  return response.text();
}

await mkdir(output, { recursive: false });
await mkdir(join(output, 'public_html'));
await mkdir(join(content, 'pages'), { recursive: true });
await cp('deployment/php-preview/index.php', join(output, 'public_html/index.php'));
await cp('deployment/php-preview/.htaccess', join(output, 'public_html/.htaccess'));
await cp('deployment/php-preview/sandbox.php', join(content, 'sandbox.php'));
await cp('public', join(content, 'assets'), { recursive: true });
await cp('.next/static', join(content, 'assets/_next/static'), { recursive: true });

let pageId = 0;
async function save(html) {
  const file = `${++pageId}.html`;
  await writeFile(join(content, 'pages', file), html);
  return file;
}

const home = await load('/');
const lineup = await load('/events');
const reservationsHome = await load('/reservations');
if (!home.includes('id="hero-film"') || !home.includes('aria-labelledby="hero-heading"') || !reservationsHome.includes('Reservation form')) throw Error('Wrong local preview.');
pages['/'] = await save(home);
pages['/events'] = await save(lineup);
pages['/reservations'] = await save(reservationsHome);
pages['/visit'] = await save(await load('/visit'));

const routes = new Set([...lineup.matchAll(/href="(\/events\/[a-z0-9-]+)"/g)].map(match => match[1]));
for (const route of routes) pages[route] = await save(await load(route));
const eventField = reservationsHome.match(/<select\b[^>]*name="event"[^>]*>([\s\S]*?)<\/select>/)?.[1] ?? '';
const events = [...new Set([...eventField.matchAll(/<option\b[^>]*value="([a-z0-9-]+)"/g)].map(match => match[1]))];
if (!events.includes('sandbox-night')) throw Error('Expected the sandbox event in the form.');
for (const event of events) {
  reservations[event] = {};
  for (const type of ['entry', 'table']) reservations[event][type] = await save(await load(`/reservations?event=${event}&type=${type}`));
}
await writeFile(join(content, 'assets/robots.txt'), await load('/robots.txt'));
await writeFile(join(content, 'assets/sitemap.xml'), await load('/sitemap.xml'));
await writeFile(join(content, 'manifest.json'), JSON.stringify({ origin, pages, reservations, events }, null, 2));
console.log(`Packed ${Object.keys(pages).length} pages, ${events.length * 2} reservation views and the original assets.`);
