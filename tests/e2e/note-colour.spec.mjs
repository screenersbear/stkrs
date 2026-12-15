// A NOTE'S OWN COLOUR (Starky, 2026-12-14: "maybe the last button here could be a color to change the color of the
// page/sticker"). Colour is the last ring on an open note's bottom row: it opens light papers, a pick paints the open
// note and its card on the wall, and Shelf takes it off. Made-up notes.
import { test, expect } from '@playwright/test';
import { watch, jot } from './_helpers.mjs';

for (const where of ['/', '/?phone']) {
  test(`${where === '/' ? 'Mac' : 'Phone'}: Colour paints a note and its card, and Shelf takes it off`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await jot(page, 'Made-up: the doubt');
    const card = page.locator('#view-wall .card:not(.folder)', { hasText: 'Made-up: the doubt' }).first();
    const id = await card.getAttribute('data-id');
    const plain = await card.evaluate((el) => getComputedStyle(el).backgroundColor);
    await card.locator('.card-open').first().click();
    const sheet = page.locator('.sheet.note');
    const colour = sheet.locator('.acts [data-act="colour"]');
    await expect(colour).toBeVisible();
    await colour.click();
    await expect(sheet.locator('.tint-panel')).toBeVisible();
    await expect(sheet.locator('[data-tint=""]')).toHaveAttribute('aria-pressed', 'true');
    // Each colour is a choice with a round dot of the colour (Starky, 2026-12-15: they had shrunk to thin lines).
    const dot = await sheet.locator('[data-tint="rose"] span').boundingBox();
    expect(dot.width).toBeGreaterThanOrEqual(14);
    expect(dot.height).toBeGreaterThanOrEqual(14);
    await expect(sheet.locator('[data-tint="rose"]')).toHaveClass(/b-choice/);
    await sheet.locator('[data-tint="rose"]').click();
    await expect(page.locator('#toast')).toContainText('Rose colour.');
    await expect(sheet.locator('.tint-panel')).toHaveCount(0);
    await expect(sheet).toHaveCSS('background-color', 'rgb(249, 211, 216)');
    await sheet.locator('[data-act="close"]').first().click();
    const same = page.locator(`#view-wall .card[data-id="${id}"]`);
    await expect(same).toHaveCSS('background-color', 'rgb(249, 211, 216)');
    await page.reload();
    await expect(same).toHaveCSS('background-color', 'rgb(249, 211, 216)'); // kept
    await same.locator('.card-open').first().click();
    await page.locator('.sheet.note .acts [data-act="colour"]').click();
    await page.locator('.sheet.note [data-tint=""]').click();
    await expect(page.locator('.sheet.note')).toHaveCSS('background-color', 'rgb(250, 250, 247)');
    await page.locator('.sheet.note [data-act="close"]').first().click();
    await expect(same).toHaveCSS('background-color', plain);
    expect(problems).toEqual([]);
  });
}

// The bottom row on a phone is one short row (Starky, 2026-12-15: "the buttons on the bottom are taking up too much
// space"), every word inside its own column.
test('Phone: the buttons at the foot of an open note sit in one short row', async ({ page }) => {
  await page.goto('/?phone');
  await jot(page, 'Made-up: one row');
  await page.locator('#view-wall .card', { hasText: 'Made-up: one row' }).locator('.card-open').first().click();
  const acts = page.locator('.sheet.note > .acts .act');
  const boxes = await acts.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
  expect(boxes.length).toBeGreaterThanOrEqual(7);
  expect(new Set(boxes.map((b) => Math.round(b.top))).size).toBe(1); // one row
  const row = await page.locator('.sheet.note > .acts').boundingBox();
  expect(row.height).toBeLessThanOrEqual(80);
  const words = await page.locator('.sheet.note > .acts .act .sh').evaluateAll((els) => els.map((e) => e.scrollWidth <= e.parentElement.getBoundingClientRect().width + 1));
  expect(words.every(Boolean)).toBe(true);
});
