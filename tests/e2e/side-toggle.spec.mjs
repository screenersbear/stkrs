// The Mac's sidebar can be hidden (Starky, 2026-12-13): a ring button in the top bar, kept on this device.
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
  await page.locator('#side-btn').click();
  await expect(side).toBeHidden();
  await expect(page.locator('#side-btn')).toHaveAttribute('aria-label', 'Show the sidebar');
  expect((await page.locator('#view-wall').boundingBox()).width).toBeGreaterThan(before + 300); // the wall takes the room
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
