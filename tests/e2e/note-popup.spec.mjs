// A NOTE ON THE MAC OPENS IN THE MIDDLE (Starky, 2026-12-12: "on desktop a note should show up as a centered popup that
// covers most of the screen instead of being in the corner"). The wall stays dimmed behind it. Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

test('a note opens as a popup in the middle that covers most of the window', async ({ page, baseURL }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the phone opens a note over the whole screen');
  const problems = watch(page, new URL(baseURL).origin);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveClass(/\btablet\b/); // the Mac's demo is a computer, not an iPad
  for (const words of ['Manifesto lines', null]) { // a page, then a plain note
    const card = words ? page.locator('#view-wall .card', { hasText: words }) : page.locator('#view-wall .card:not(.folder):not(.card-row)').first();
    await card.locator('.card-open').first().click();
    const sheet = page.locator('.sheet.show');
    await expect(sheet).toHaveClass(/\bnote\b/);
    await page.waitForTimeout(250); // let it settle into place
    const box = await sheet.boundingBox();
    expect(box.width).toBeGreaterThan(1440 * 0.75);
    expect(box.height).toBeGreaterThan(900 * 0.8);
    expect(Math.abs(box.x + box.width / 2 - 720)).toBeLessThanOrEqual(2); // centred left to right
    await expect(page.locator('.sheet-back')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.sheet')).toHaveCount(0);
  }
  expect(problems).toEqual([]);
});

// Starky, 2026-12-22, about the weekly review: "stuff opening out all the way to the side like this is awkward".
for (const size of [{ width: 2000, height: 1100 }, { width: 1000, height: 640 }]) {
  test(`Options, the weekly review and How it works open in the middle too (${size.width} wide)`, async ({ page, baseURL }, info) => {
    test.skip(info.project.name !== 'desktop-chrome', 'the phone opens them over the whole screen');
    const problems = watch(page, new URL(baseURL).origin);
    await page.setViewportSize(size);
    await page.goto('/');
    const sheet = page.locator('.sheet.show');
    const inTheMiddle = async (label) => {
      await expect(sheet).toHaveAttribute('aria-label', label);
      await page.waitForTimeout(250); // let it settle into place
      const box = await sheet.boundingBox();
      expect(Math.abs(box.x + box.width / 2 - size.width / 2)).toBeLessThanOrEqual(2);
      expect(box.width).toBeLessThanOrEqual(620);
      expect(box.y).toBeGreaterThan(41); // under the window's bar
      expect(box.y + box.height).toBeLessThan(size.height); // all of it on screen; what is longer scrolls inside
    };
    await page.locator('#settings-btn').click();
    await inTheMiddle('Options');
    expect(await page.locator('.sheet-body').evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
    await sheet.locator('[data-act="review"]').click();
    await inTheMiddle('Weekly review');
    await page.mouse.click(8, size.height - 8); // a press on the wall beside it steps out
    await expect(page.locator('.sheet')).toHaveCount(0);
    await page.locator('#settings-btn').click();
    await sheet.locator('[data-act="how"]').click();
    await inTheMiddle('How it works');
    expect(problems).toEqual([]);
  });
}
