// Archive (Starky, 2026-12-06: "add an archive option"): a note leaves the wall but is kept; Options opens the archive,
// where Restore puts it back on the wall.
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

test('archive a note, find it in the archive from Options, and restore it', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await page.locator('#capture-text').fill('Put this one away');
  await page.locator('#capture-text').press('Enter');
  const card = page.locator('#view-wall .card', { hasText: 'Put this one away' });
  await card.locator('.card-open').click();
  await page.locator('.sheet [data-act="archive"]').click();
  await expect(page.locator('.toast')).toContainText('Archived.');
  await expect(card).toHaveCount(0);

  await page.locator('#settings-btn').click();
  await expect(page.locator('.sheet')).toContainText('1 note put away, kept in your files.');
  await page.locator('.sheet [data-act="archive"]').click();
  await expect(page.locator('#view-wall .wall-note')).toContainText('The archive');
  await expect(page.locator('#view-wall .card')).toHaveCount(1);
  await expect(card).toHaveCount(1);

  await card.locator('.card-open').click();
  await page.locator('.sheet [data-act="restore"]').click();
  await expect(page.locator('.sheet [data-act="archive"]')).toBeVisible();
  await page.locator('.sheet [data-act="close"]').first().click();
  await expect(page.locator('#view-wall')).toContainText('Nothing in the archive yet.');
  await page.locator('#view-wall .wall-note [data-filter=""]').click();
  await expect(page.locator('#view-wall .wall-note')).toHaveCount(0);
  await expect(card).toHaveCount(1);
  expect(problems).toEqual([]);
});
