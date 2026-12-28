// A NOTE'S OWN COLOR (Starky, 2026-12-14: "maybe the last button here could be a color to change the color of the
// page/sticker"). Color is the last ring on an open note's bottom row: it opens light papers, a pick paints the open
// note and its card on the wall, and Shelf takes it off. Made-up notes.
import { test, expect } from '@playwright/test';
import { watch, jot, press } from './_helpers.mjs';

for (const where of ['/', '/?phone']) {
  test(`${where === '/' ? 'Mac' : 'Phone'}: Color paints a note and its card, and Shelf takes it off`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await jot(page, 'Made-up: the doubt');
    const card = page.locator('#view-wall .card:not(.folder)', { hasText: 'Made-up: the doubt' }).first();
    const id = await card.getAttribute('data-id');
    const plain = await card.evaluate((el) => getComputedStyle(el).backgroundColor);
    await card.locator('.card-open').first().click();
    const sheet = page.locator('.sheet.note');
    // Color sits behind More (Starky, 2026-12-16): More opens the rest at the foot, in the row's place.
    await sheet.locator('.acts [data-act="more"]').click();
    // The same row, the same height, its X where More was (Starky, 2026-12-21: the bar keeps its shape).
    await expect(sheet.locator('> .acts.more-row')).toBeVisible();
    await expect(sheet.locator('> .acts .act').last().locator('.sh')).toHaveText('Close');
    const box = () => sheet.locator('> .acts').evaluate((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height)]; });
    await sheet.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished))); // opened all the way, or a busy computer measures it still growing
    const opened = await box();
    await sheet.locator('.more-row [data-act="more"]').click(); // its X
    await expect(sheet.locator('.more-row')).toHaveCount(0);
    await expect.poll(box).toEqual(opened); // closed again: the very same place and height
    await press(page, 'color', '.sheet.note');
    await expect(sheet.locator('.tint-panel')).toBeVisible();
    // It opens at the foot, over the bottom buttons, until a pick or its X (Starky, 2026-12-16).
    await expect(sheet.locator('.acts')).toHaveCount(0);
    await expect(sheet.locator('.more-row')).toHaveCount(0);
    const foot = await sheet.locator('.tint-panel').boundingBox();
    const whole = await sheet.boundingBox();
    expect(foot.y + foot.height).toBeGreaterThan(whole.y + whole.height - 60);
    await sheet.locator('.tint-panel [data-act="color"]').click(); // its X
    await expect(sheet.locator('.tint-panel')).toHaveCount(0);
    await expect(sheet.locator('.acts [data-act="more"]')).toBeVisible(); // the row is back
    await press(page, 'color', '.sheet.note');
    await expect(sheet.locator('[data-tint=""]')).toHaveAttribute('aria-pressed', 'true');
    // Each color is a choice with a round dot of the color (Starky, 2026-12-15: they had shrunk to thin lines).
    const dot = await sheet.locator('[data-tint="rose"] span').boundingBox();
    expect(dot.width).toBeGreaterThanOrEqual(14);
    expect(dot.height).toBeGreaterThanOrEqual(14);
    await expect(sheet.locator('[data-tint="rose"]')).toHaveClass(/b-choice/);
    await sheet.locator('[data-tint="rose"]').click();
    await expect(page.locator('#toast')).toContainText('Rose color.');
    await expect(sheet.locator('.tint-panel')).toHaveCount(0);
    await expect(sheet.locator('.acts')).toBeVisible(); // the buttons are back
    await expect(sheet).toHaveCSS('background-color', 'rgb(249, 211, 216)');
    await sheet.locator('[data-act="close"]').first().click();
    const same = page.locator(`#view-wall .card[data-id="${id}"]`);
    await expect(same).toHaveCSS('background-color', 'rgb(249, 211, 216)');
    await page.reload();
    await expect(same).toHaveCSS('background-color', 'rgb(249, 211, 216)'); // kept
    await same.locator('.card-open').first().click();
    await press(page, 'color', '.sheet.note');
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
  await expect(acts).toHaveCount(5); // Pin, Attach, Move, Share, More (his pick, 2026-12-16), once the note has loaded
  const boxes = await acts.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
  expect(new Set(boxes.map((b) => Math.round(b.top))).size).toBe(1); // one row
  const row = await page.locator('.sheet.note > .acts').boundingBox();
  expect(row.height).toBeLessThanOrEqual(80);
  const words = await page.locator('.sheet.note > .acts .act .sh').evaluateAll((els) => els.map((e) => e.scrollWidth <= e.parentElement.getBoundingClientRect().width + 1));
  expect(words.every(Boolean)).toBe(true);
});
