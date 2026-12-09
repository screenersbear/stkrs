// Return before an item's first letter (Starky, 2026-12-09: "move that current entry down an entry and let me type
// where I left the cursor"): in an open checklist and on the jot bar with Checklist on. Made-up notes only.
import { test, expect } from '@playwright/test';

test('open checklist: Return before the first letter moves the item down, and typing goes where the caret was', async ({ page }) => {
  await page.goto('/');
  await page.locator('#capture .jot-list').click();
  await page.locator('#capture-text').fill('Made-up milk');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Made-up eggs');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click();
  await page.locator('#view-wall .card', { hasText: 'Made-up milk' }).first().locator('.card-open').click();
  const items = page.locator('.sheet .item-words[data-line]');
  await expect(items).toHaveCount(2);
  await items.nth(1).click();
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Made-up bread');
  await expect(items).toHaveCount(3);
  await expect(items.nth(0)).toHaveValue('Made-up milk');
  await expect(items.nth(1)).toHaveValue('Made-up bread');
  await expect(items.nth(2)).toHaveValue('Made-up eggs');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter'); // at the end it is a new item under, as before
  await expect(items).toHaveCount(4);
  await expect(items.nth(3)).toHaveValue('Made-up eggs');
});

test('jot bar with Checklist on: Return before the first letter moves the line down and keeps the caret up', async ({ page }) => {
  await page.goto('/');
  await page.locator('#capture .jot-list').click();
  const box = page.locator('#capture-text');
  await box.click();
  await page.keyboard.type('Made-up tape');
  await box.evaluate((el) => el.setSelectionRange(2, 2)); // just after the ring (Home can stop at a wrapped line)
  await page.keyboard.press('Enter');
  await page.keyboard.type('Made-up gels');
  await expect(box).toHaveValue('○ Made-up gels\n○ Made-up tape');
});
