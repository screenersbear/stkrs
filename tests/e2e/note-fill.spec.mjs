// An open note's words fill the screen down to the buttons, and grow with what is written, so the whole note scrolls
// as one (Starky, 2026-12-16: the text was cut off halfway down the phone, in a small box, with an empty gap under it).
// With the keyboard up the note ends at the keyboard, and the buttons step aside until it goes down.
import { test, expect } from '@playwright/test';
import { jot } from './_helpers.mjs';

const LONG = Array.from({ length: 40 }, (_, i) => `Made-up line ${i + 1} of a long note about a shoot.`).join('\n\n');

// A plain note (a line, no photos), opened; long: its words then run far past the screen.
async function openFirst(page, long = false) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?phone');
  await jot(page, 'Made-up short note');
  await page.locator('#view-wall .card .card-open').first().click();
  await expect(page.locator('.sheet .acts')).toBeVisible();
  if (long) await page.locator('.sheet #words').fill(LONG);
}

test('a short note: the words reach down to the buttons, with no empty gap', async ({ page }) => {
  await openFirst(page);
  const words = await page.locator('.sheet #words').boundingBox();
  const acts = await page.locator('.sheet .acts').boundingBox();
  expect(acts.y - (words.y + words.height)).toBeLessThan(40);
});

test('a long note: the words never scroll in a box of their own; the note scrolls as one', async ({ page }) => {
  await openFirst(page, true);
  const box = page.locator('.sheet #words');
  await expect.poll(() => box.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(2);
  const body = page.locator('.sheet .sheet-body');
  expect(await body.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  // Typing more keeps it so.
  await box.click();
  await page.keyboard.press('Control+End');
  await page.keyboard.type('\n\nMore made-up words at the very end.');
  expect(await box.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(2);
});

test('with the keyboard up the note ends at the keyboard and the buttons step aside', async ({ page }) => {
  await openFirst(page, true);
  await page.locator('.sheet #words').click();
  const keys = (height) => page.evaluate((h) => {
    Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: () => h });
    window.visualViewport.dispatchEvent(new Event('resize'));
  }, height);
  await keys(450);
  await expect.poll(async () => Math.round((await page.locator('.sheet').boundingBox()).height)).toBe(450);
  await expect(page.locator('.sheet .acts')).toBeHidden();
  await keys(844);
  await expect.poll(async () => Math.round((await page.locator('.sheet').boundingBox()).height)).toBe(844);
  await expect(page.locator('.sheet .acts')).toBeVisible();
});
