// Checklist items wrap and take more than one line (Starky, 2026-12-07): Shift-Return goes to the next line in the
// same item, Return still makes a new item, and a long item breaks onto new lines instead of running off the screen.
import { test, expect } from '@playwright/test';

async function openChecklist(page, words) {
  await page.locator('#capture .jot-list').click();
  await page.locator('#capture-text').fill(words);
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  await page.locator('#view-wall .card', { hasText: words.split('\n')[0] }).first().locator('.card-open').click();
}

test('Shift-Return: a second line in the same item; Return: a new item', async ({ page }) => {
  await page.goto('/');
  await openChecklist(page, 'Made-up tape');
  const first = page.locator('.sheet .item-words[data-line]').first();
  await first.click();
  await page.keyboard.press('End');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.type('the black one');
  await expect(page.locator('.sheet .item-words[data-line]')).toHaveCount(1);
  await expect(first).toHaveValue('Made-up tape\nthe black one');
  await page.keyboard.press('Enter');
  await expect(page.locator('.sheet .item-words[data-line]')).toHaveCount(2);
  await page.keyboard.press('Escape');
  const card = page.locator('#view-wall .card', { hasText: 'Made-up tape' });
  await expect(card.locator('.card-items .item').first()).toContainText('the black one');
  await page.reload();
  await card.locator('.card-open').click();
  await expect(page.locator('.sheet .item-words[data-line]').first()).toHaveValue('Made-up tape\nthe black one');
});

for (const where of ['/', '/?phone']) {
  test(`at ${where}: a long item wraps onto new lines and stays on the screen`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(where);
    const long = 'Made-up item with a great many words so that it can never fit on one line of a phone or a narrow window';
    await openChecklist(page, long);
    const item = page.locator('.sheet .item-words[data-line]').first();
    await expect(item).toHaveValue(long);
    const box = await item.boundingBox();
    expect(box.height).toBeGreaterThan(50); // more than one line
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    expect(await item.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  });
}
