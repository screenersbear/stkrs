// THE IPAD (Starky, 2026-12-09: "I want to have this visible on my ipad but the look appears broken"). The phone site
// on a tablet-sized screen takes the Mac's look, full screen, while keeping its notes like the phone. Made-up notes.
import { test, expect } from '@playwright/test';
import { watch, jot } from './_helpers.mjs';

const sizes = [
  { name: 'landscape', viewport: { width: 1080, height: 810 }, side: true },
  { name: 'portrait', viewport: { width: 810, height: 1080 }, side: false },
];

for (const size of sizes) {
  test.describe(`iPad ${size.name}`, () => {
    test.use({ viewport: size.viewport, screen: size.viewport, hasTouch: true });
    test('the phone site takes the Mac look, and a note opens over the wall', async ({ page, baseURL }) => {
      const problems = watch(page, new URL(baseURL).origin);
      // A real iPad reads 5 fingers; Playwright's WebKit on Linux reads 0 even with touch on, so CI read a computer.
      await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5 }));
      await page.goto('/?phone');
      const html = page.locator('html');
      await expect(html).toHaveClass(/\bmac\b/);
      await expect(html).toHaveClass(/\btablet\b/);
      await expect(html).not.toHaveClass(/\bphone\b/);
      await expect(page.locator('.win-frame')).toBeHidden(); // full screen, no window edge
      await expect(page.locator('#sync-line')).toBeHidden(); // the pairing line below says it once
      await expect(page.locator('.side-shelves')).toBeVisible({ visible: size.side });
      for (const words of ['Made-up: first thought', 'Made-up: second thought']) {
        await jot(page, words);
      }
      const cards = page.locator('#view-wall .card:not(.folder):not(.card-row)');
      await expect(cards).toHaveCount(2);
      const bar = await page.locator('.win-bar').boundingBox();
      const pin = await page.locator('#search-btn').boundingBox();
      expect(pin.height).toBeGreaterThanOrEqual(40); // big enough for a finger
      expect(pin.y + pin.height).toBeLessThanOrEqual(bar.y + bar.height);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      expect(wide).toBe(true); // nothing spills off the side
      await cards.first().locator('.card-top span').first().click();
      await expect(page.locator('.sheet.show')).toBeVisible();
      // A note opens over the whole screen, like the phone (Starky, 2026-12-10: at the side, a scroll moved the wall).
      await page.waitForTimeout(250);
      const sheet = await page.locator('.sheet.show').boundingBox();
      expect(sheet.x).toBe(0);
      expect(sheet.y).toBe(0);
      expect(sheet.width).toBe(size.viewport.width);
      expect(sheet.height).toBe(size.viewport.height);
      await expect(page.locator('.sheet-back')).toBeHidden();
      // Its buttons sit together at the left, like the Mac's popup, not spread edge to edge (2026-12-17).
      const [first, second] = await Promise.all(['pin', 'attach'].map((act) => page.locator(`.sheet .acts [data-act="${act}"]`).boundingBox()));
      expect(second.x - (first.x + first.width)).toBeLessThan(60);
      expect(await page.locator('#view-wall').evaluate((el) => getComputedStyle(el).overflowY)).toBe('hidden'); // the wall stays put
      await page.keyboard.press('Escape');
      await expect(page.locator('.sheet')).toHaveCount(0);
      expect(await page.locator('#view-wall').evaluate((el) => getComputedStyle(el).overflowY)).not.toBe('hidden');
      expect(problems).toEqual([]);
    });
  });
}

// Held sideways, a project's wall sits between the shelves and the Stages column (2026-12-17): it took the phone's two
// columns there, about 120px each, and broke "Shoots & looks" into four lines. The iPad counts columns like the Mac.
test.describe('iPad landscape, a project', () => {
  test.use({ viewport: { width: 1024, height: 768 }, screen: { width: 1024, height: 768 }, hasTouch: true });
  test('its wall has one column of cards, wide enough for a shelf name on one line', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5 }));
    await page.goto('/?phone');
    await jot(page, 'Made-up: a slow push-in by the window');
    await page.locator('#view-wall .card .card-open').first().click();
    await page.locator('.sheet .acts [data-act="move"]').click();
    await page.locator('.sheet [data-into="new"]').click();
    await page.locator('.ask .ask-name').click(); // it asks for the name: the note's own title
    await page.locator('.ask [data-ask="yes"]').click(); // it asks first (2026-12-21)
    await page.locator('[data-proj="back"]').click(); // it opened the new project (handoff 22): back to the main wall
    await page.locator('#view-wall .folder:not(.folder-new) .card-open').click();
    await expect(page.locator('#plog')).toBeVisible(); // the Stages column on the right
    const cards = page.locator('#view-wall .cards').first();
    await expect(cards).toHaveCSS('--cols', '1');
    const label = await page.locator('#view-wall .card .card-top span').first().boundingBox();
    expect(label.height).toBeLessThan(24); // one line
  });
});

test.describe('a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 } });
  test('keeps the phone look', async ({ page }) => {
    await page.goto('/?phone');
    await expect(page.locator('html')).toHaveClass(/\bphone\b/);
    await expect(page.locator('html')).not.toHaveClass(/\btablet\b/);
  });
});
