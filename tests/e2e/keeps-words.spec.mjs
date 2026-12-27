// Nothing he wrote is lost (2026-12-24): a note left open while another device changed it, and a save that failed.
import { test, expect } from '@playwright/test';
import { jot, started } from './_helpers.mjs';

// The same note, changed as another device would (the engine sees a newer version it was not sent from this page).
const changedElsewhere = (page, was, text) => page.evaluate(async ([start, words]) => {
  const { scraps } = await (await fetch('./api/scraps')).json();
  const scrap = scraps.find((s) => s.text.startsWith(start));
  await fetch('./api/save', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ scrap: { ...scrap, text: words, changed: new Date().toISOString() } }) });
}, [was, text]);
const texts = (page) => page.evaluate(async () => (await (await fetch('./api/scraps')).json()).scraps.map((s) => s.text));

test('typing in an open note never writes over a version that came in meanwhile', async ({ page }) => {
  await page.goto('/');
  await jot(page, 'Made-up: open for days');
  await page.locator('#view-wall .card', { hasText: 'Made-up: open for days' }).first().locator('.card-open').click();
  const words = page.locator('.sheet #words');
  await words.click();
  await changedElsewhere(page, 'Made-up: open for days', 'Made-up: open for days, and more from the phone');
  await page.waitForTimeout(2500); // the page has looked again; his cursor is in the note, so it is left alone
  await words.press('End');
  await words.pressSequentially(' typed here');
  await expect.poll(() => texts(page)).toContain('Made-up: open for days typed here');
  expect((await texts(page)).some((t) => t.startsWith('Made-up: open for days, and more from the phone'))).toBe(true);
});

test('an open note he is not typing in shows the newer version', async ({ page }) => {
  await page.goto('/');
  await jot(page, 'Made-up: left open');
  await page.locator('#view-wall .card', { hasText: 'Made-up: left open' }).first().locator('.card-open').click();
  const words = page.locator('.sheet #words');
  await words.evaluate((e) => e.blur());
  await changedElsewhere(page, 'Made-up: left open', 'Made-up: left open, newer');
  await expect.poll(() => words.evaluate((el) => el.value)).toBe('Made-up: left open, newer');
});

test('words whose save fails come back to the jot box, and stay a draft', async ({ page }) => {
  await page.goto('/');
  await started(page);
  await page.route('**/api/save', (route) => route.abort());
  await page.locator('#jot-title').click();
  await page.locator('#jot-title').fill('Made-up: do not lose me');
  await page.locator('#capture-text').fill('second line');
  await page.locator('#capture .jot-save').click();
  await expect(page.locator('#jot-title')).toHaveValue('Made-up: do not lose me');
  await expect(page.locator('#capture-text')).toHaveValue('second line');
  await page.reload();
  await started(page);
  await expect(page.locator('#jot-title')).toHaveValue('Made-up: do not lose me');
  await page.locator('#jot-title').click();
  await page.locator('#capture .jot-save').click(); // the route is still down after a reload
  await expect(page.locator('#jot-title')).toHaveValue('Made-up: do not lose me');
  await page.unroute('**/api/save');
  await page.locator('#capture .jot-save').click();
  await expect(page.locator('#view-wall .card', { hasText: 'Made-up: do not lose me' })).toHaveCount(1);
  await expect(page.locator('#jot-title')).toHaveValue('');
  expect(await page.evaluate(() => localStorage.getItem('stkrs-draft'))).toBe(null);
});

test('every word typed is in the draft, before the box is shut', async ({ page }) => {
  await page.goto('/');
  await started(page);
  await page.locator('#jot-title').click();
  await page.locator('#jot-title').fill('Made-up: half an idea');
  await page.locator('#capture-text').fill('and a long thought');
  await page.reload();
  await started(page);
  await expect(page.locator('#jot-title')).toHaveValue('Made-up: half an idea');
  await expect(page.locator('#capture-text')).toHaveValue('and a long thought');
});
