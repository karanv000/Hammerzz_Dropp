import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 320, height: 700 } });

test('the mobile hero lines up both actions and the lighting picker within the opening screen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const hero = page.getByRole('region', { name: /Goa, turn it up/i });
    const heroBox = (await hero.boundingBox())!;
    const lineup = (await hero.getByRole('link', { name: 'Explore the lineup' }).boundingBox())!;
    const visit = (await hero.getByRole('link', { name: 'Plan your visit' }).boundingBox())!;
    const chat = (await page.locator('a[aria-label="Chat with us on WhatsApp"]').boundingBox())!;
    const lights = (await hero.locator('summary[aria-label="Lights"]').boundingBox())!;
    expect(heroBox.y).toBeCloseTo(0, 0);
    expect(heroBox.height).toBeCloseTo(viewport.height, 0);
    const centerY = (box: typeof lineup) => box.y + box.height / 2;
    expect(lineup.x + lineup.width).toBeLessThan(visit.x);
    expect(visit.x + visit.width).toBeLessThan(lights.x);
    const title = hero.getByRole('heading', { level: 1 });
    await expect(title).toHaveCSS('font-size', viewport.width === 320 ? '24px' : '28.665px');
    expect(centerY(lineup)).toBeGreaterThan(viewport.height / 2);
    expect(centerY(lineup)).toBeCloseTo(centerY(visit), 0);
    expect(centerY(lights)).toBeCloseTo(centerY(visit), 0);
    expect(lights.x + lights.width).toBeLessThan(viewport.width);
    expect(Math.max(lineup.y + lineup.height, visit.y + visit.height, lights.y + lights.height)).toBeLessThan(chat.y);
    for (const control of [lineup, visit, lights]) expect(control.height).toBeGreaterThanOrEqual(44);
  }
});

test('primary pages and heading text fit a 320-pixel mobile viewport', async ({ page }) => {
  const paths = ['/', '/events', '/events/madmen-live-2026-12-06', '/visit', '/reservations'];
  for (const path of paths) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const heading = page.getByRole('heading', { level: 1 });
    await expect(heading).toBeVisible();
    const bounds = await heading.evaluate(element => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const text = range.getBoundingClientRect();
      return { left: text.left, right: text.right, pageWidth: document.documentElement.scrollWidth };
    });
    expect(bounds.pageWidth, path).toBeLessThanOrEqual(320);
    expect(bounds.left, path).toBeGreaterThanOrEqual(-1);
    expect(bounds.right, path).toBeLessThanOrEqual(321);
  }
});
