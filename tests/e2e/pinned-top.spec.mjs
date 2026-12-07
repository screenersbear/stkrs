// THE PINNED TOP (Starky, 2026-12-06): the bar, the rings and the jot bar stay put on a faux white band (#F3F2EB) with
// an ink hairline; the cards scroll under it, and a pull past the top never shows bare white.
import { test, expect } from '@playwright/test';

const BAND = 'rgb(243, 242, 235)';
const PAPER = 'rgb(250, 250, 247)';

async function fillWall(page, count) {
  for (let i = 0; i < count; i += 1) {
    await page.locator('#capture-text').fill(`Made-up note ${i} for the band`);
    await page.locator('#capture .capture-go').click();
    await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  }
  await expect(page.locator('#view-wall .card')).toHaveCount(count);
}

const topOf = async (locator) => (await locator.boundingBox()).y;

test('the phone: the band stays put while about 40 notes scroll under it, to the very end', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/?phone');
  await fillWall(page, 40);
  const before = [await topOf(page.locator('#side')), await topOf(page.locator('#capture'))];
  await page.locator('#view-wall').evaluate((v) => { v.scrollTop = v.scrollHeight; });
  expect(await page.locator('#view-wall').evaluate((v) => v.scrollTop)).toBeGreaterThan(200);
  expect([await topOf(page.locator('#side')), await topOf(page.locator('#capture'))]).toEqual(before);
  await expect(page.locator('.top-band')).toHaveCSS('background-color', BAND);
  await expect(page.locator('.top-band')).toHaveCSS('border-bottom-width', '1px');
  await expect(page.locator('.top-band')).toHaveCSS('border-bottom-color', 'rgb(49, 61, 69)');
  await expect(page.locator('#side')).toHaveCSS('background-color', BAND);
  await expect(page.locator('.win-bar')).toHaveCSS('background-color', BAND);
  await expect(page.locator('body')).toHaveCSS('background-color', BAND); // what a pull past the top shows
  await expect(page.locator('main')).toHaveCSS('background-color', PAPER);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#F3F2EB');
});

test('the phone: an empty wall and a short one keep the same band, and the Loose label scrolls with the cards', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/?phone');
  const bandFoot = async () => { const b = await page.locator('.top-band').boundingBox(); return b.y + b.height; };
  await expect(page.locator('#side .ring-pick').first()).toBeVisible();
  const empty = await bandFoot();
  await fillWall(page, 4);
  expect(await bandFoot()).toBe(empty);
  const label = page.locator('#view-wall .sh').first();
  expect(await topOf(label)).toBeGreaterThanOrEqual(empty);
  expect(await label.evaluate((el) => el.closest('.view')?.id)).toBe('view-wall');
});

test('the Mac: the jot bar stays at the top of the wall column on the band; the shelves column stays paper', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.locator('#view-wall .card').first()).toBeVisible();
  const before = await topOf(page.locator('#capture'));
  await page.locator('#view-wall').evaluate((v) => { v.scrollTop = 300; });
  expect(await page.locator('#view-wall').evaluate((v) => v.scrollTop)).toBeGreaterThan(0);
  expect(await topOf(page.locator('#capture'))).toBe(before);
  await expect(page.locator('.top-band')).toHaveCSS('background-color', BAND);
  await expect(page.locator('.win-bar')).toHaveCSS('background-color', BAND);
  await expect(page.locator('#side')).not.toHaveCSS('background-color', BAND);
});

test('Routes shows no empty band', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.locator('.tab[data-view="routes"]').click();
  await expect(page.locator('.top-band')).toBeHidden();
});
