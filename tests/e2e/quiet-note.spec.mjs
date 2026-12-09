// An open note gets to the writing at once (Starky, 2026-12-09: "the stuff at the top is too distracting ... show
// more of your note"; "always open to the top of a list, not the bottom"; "make text font even bigger"). Made-up notes.
import { test, expect } from '@playwright/test';

test('a long checklist opens at its top on the Mac', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 });
  await page.goto('/');
  await page.locator('#capture .jot-list').click();
  const box = page.locator('#capture-text');
  await box.click();
  for (let i = 1; i <= 16; i += 1) {
    await page.keyboard.type(`Made-up item ${i}`);
    if (i < 16) await page.keyboard.press('Enter');
  }
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click();
  await page.locator('#view-wall .card', { hasText: 'Made-up item 1' }).first().locator('.card-open').click();
  await expect(page.locator('.sheet .item-words[data-line]')).toHaveCount(16);
  await page.waitForTimeout(300);
  expect(await page.locator('.sheet .sheet-body').evaluate((e) => e.scrollTop)).toBe(0);
  await expect(page.locator('.sheet .item-words[data-line]').first()).toBeInViewport();
});

for (const where of ['/', '/?phone']) {
  test(`${where === '/' ? 'Mac' : 'Phone'}: the writing starts high in an open note, in big type`, async ({ page }) => {
    await page.goto(where);
    await page.locator('#capture-text').fill('Made-up: a thought to keep writing');
    await page.locator('#capture .capture-go').click();
    await page.locator('.ask [data-ask="no"]').click();
    await page.locator('#view-wall .card', { hasText: 'Made-up: a thought' }).first().locator('.card-open').click();
    const words = page.locator('.sheet #words');
    const head = await page.locator('.sheet .sheet-head').boundingBox();
    const top = await words.boundingBox();
    expect(top.y - (head.y + head.height)).toBeLessThan(200); // the dot line, Next phase and the title only
    await expect(page.locator('.sheet .path')).toHaveCount(0); // Next phase folded
    const size = await words.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    const plus = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--plus')) || 0);
    expect(size - plus).toBe(19);
  });
}
