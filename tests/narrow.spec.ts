import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 320, height: 700 } });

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
