// The Mac's sidebar can be hidden (Starky, 2026-12-13) from a ring on the sidebar itself; hidden, the ring waits on a
// thin spine at the left edge. Kept on this device.
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

test('Mac: the sidebar hides and comes back, and stays as he left it', async ({ page, baseURL }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the phone has no sidebar, only its rings row');
  const problems = watch(page, new URL(baseURL).origin);
  await page.setViewportSize({ width: 1300, height: 800 });
  await page.goto('/');
  const side = page.locator('#side');
  await expect(side).toBeVisible();
  const before = (await page.locator('#view-wall').boundingBox()).width;
  const box = await side.boundingBox();
  const ring = await page.locator('#side-btn').boundingBox();
  expect(ring.x).toBeGreaterThan(box.x + box.width / 2); // on the sidebar's own top right corner
  expect(ring.x + ring.width).toBeLessThanOrEqual(box.x + box.width);
  expect(ring.y).toBeLessThan(box.y + 40);
  expect(await page.locator('.win-bar #side-btn').count()).toBe(0); // no longer in the top bar
  await page.locator('#side-btn').click();
  await expect(side).toBeHidden();
  await expect(page.locator('#side-btn')).toHaveAttribute('aria-label', 'Show the sidebar');
  const wall = await page.locator('#view-wall').boundingBox();
  expect(wall.width).toBeGreaterThan(before + 300); // the wall takes the room
  const spine = await page.locator('#side-btn').boundingBox();
  expect(spine.x).toBeLessThan(20); // the ring waits on the spine at the left edge
  expect(spine.x + spine.width).toBeLessThanOrEqual(wall.x); // and never covers the wall
  const seen = await page.locator('#side-btn').evaluate((e) => getComputedStyle(e).color !== getComputedStyle(e).backgroundColor);
  expect(seen).toBe(true); // its sidebar mark shows (paper on paper had hidden it)
  await page.reload();
  await expect(side).toBeHidden();
  await page.locator('#side-btn').click();
  await expect(side).toBeVisible();
  await expect(page.locator('#side-btn')).toHaveAttribute('aria-pressed', 'false');
  expect(problems).toEqual([]);
});

test('the phone shows no sidebar button', async ({ page }) => {
  await page.goto('/?phone');
  await expect(page.locator('#side-btn')).toBeHidden();
});
