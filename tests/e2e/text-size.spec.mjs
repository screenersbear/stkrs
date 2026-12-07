// Text size (Starky, 2026-12-06): the Mac at the standard size, the phone bigger, and a slider in Options on both that
// this device remembers.
import { test, expect } from '@playwright/test';

const size = (page) => page.locator('#view-wall .card-title').first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));

test('the slider in Options changes the text at once, is remembered, and Usual size puts it back', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#view-wall .card').first()).toBeVisible();
  const usual = await size(page);
  await page.locator('#settings-btn').click();
  const slider = page.locator('#text-size');
  await expect(slider).toHaveValue('0');
  await slider.fill('6');
  await expect.poll(() => size(page)).toBe(usual + 6);
  await expect(page.locator('[data-act="text-usual"]')).toBeVisible();
  await page.reload();
  await expect.poll(() => size(page)).toBe(usual + 6);
  await page.locator('#settings-btn').click();
  await page.locator('[data-act="text-usual"]').click();
  await expect.poll(() => size(page)).toBe(usual);
  await expect(page.locator('[data-act="text-usual"]')).toHaveCount(0);
});

test('the phone starts 2px bigger than the Mac', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#view-wall .card').first()).toBeVisible();
  const mac = await size(page);
  await page.goto('/?phone');
  await page.locator('#capture-text').fill('Size check: a note long enough, past sixty letters, to keep the normal title size');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  await expect(page.locator('#view-wall .card').first()).toBeVisible();
  expect(await size(page)).toBe(mac + 2);
});
