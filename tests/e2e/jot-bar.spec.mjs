// The jot bar takes a tap anywhere on it (Starky, 2026-12-06: "I cant tap the bar to type though on the phone"):
// its padded edges and the blinking block start typing too; its buttons still do their own job.
import { test, expect } from '@playwright/test';

test('a tap on the bar\'s edge or on the blinking block starts typing', async ({ page }) => {
  await page.goto('/?phone');
  const bar = page.locator('#capture');
  const box = page.locator('#capture-text');
  await bar.click({ position: { x: 4, y: 4 } });
  await expect(box).toBeFocused();
  await box.blur();
  const size = await bar.boundingBox();
  await bar.click({ position: { x: 40, y: size.height - 3 } });
  await expect(box).toBeFocused();
  await box.blur();
  await page.locator('#capture .block').click({ force: true });
  await expect(box).toBeFocused();
});

test('the Checklist switch on the bar still switches, and the + still keeps', async ({ page }) => {
  await page.goto('/?phone');
  await page.locator('#capture .jot-list').click();
  await expect(page.locator('#capture .jot-list')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#capture .jot-list').click();
  await page.locator('#capture-text').fill('Edge tap note');
  await page.locator('#capture .capture-go').click();
  await expect(page.locator('#view-wall .card', { hasText: 'Edge tap note' })).toBeVisible();
});
