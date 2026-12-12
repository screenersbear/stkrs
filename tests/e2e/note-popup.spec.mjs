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
