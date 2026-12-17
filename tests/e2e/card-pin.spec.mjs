// PIN FROM THE CARD (Starky, 2026-12-09: "put the pin button in the preview of a sticker, dont make the user have to
// open to unpin or pin"): the small pin on a card pins or unpins it where it is, without opening it. Made-up notes.
import { test, expect } from '@playwright/test';
import { watch, jot } from './_helpers.mjs';

for (const where of ['/', '/?phone']) {
  test(`${where === '/' ? 'Mac' : 'Phone'}: a card's pin pins it to the top and unpins it, and the note stays closed`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    if (where !== '/') {
      for (const words of ['Made-up: first', 'Made-up: second']) {
        await jot(page, words);
      }
    }
    const cards = page.locator('#view-wall .card:not(.folder):not(.card-row):not(.card-nearly)'); // whole cards, not Earlier's rows
    const last = cards.last();
    const id = await last.getAttribute('data-id');
    const card = page.locator(`#view-wall .card[data-id="${id}"]`);
    await card.locator('.card-pin').click();
    await expect(page.locator('.sheet')).toHaveCount(0); // it did not open
    await expect(page.locator('#toast')).toContainText('Pinned to the top.');
    await expect(cards.first()).toHaveAttribute('data-id', id);
    await expect(card.locator('.card-pin')).toHaveAttribute('aria-pressed', 'true');
    // The first press on the wall also fetches the press-and-hold options: let them land, or the reload cuts them off.
    await page.waitForFunction(() => performance.getEntriesByType('resource').some((r) => r.name.endsWith('/logic/hold-html.mjs') && r.responseEnd > 0));
    await page.reload();
    await expect(card.locator('.card-pin')).toHaveAttribute('aria-pressed', 'true'); // kept
    await card.locator('.card-pin').click();
    await expect(page.locator('#toast')).toContainText('Unpinned.');
    await expect(card.locator('.card-pin')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.sheet')).toHaveCount(0);
    const box = await card.locator('.card-pin').boundingBox();
    const edge = await card.boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual(edge.x + edge.width); // inside its card
    expect(problems).toEqual([]);
  });
}
