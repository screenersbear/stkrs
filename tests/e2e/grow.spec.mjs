// GROW, SAFELY (Starky, 2026-12-06: "I hit grow and it removed my list"). Grow asks first and says what it will do,
// the items stay as lines in the page, and Undo brings the checklist back.
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

test('Grow asks first, keeps every item, and Undo brings the checklist back', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await page.locator('#capture-text').fill('Studio kit\n- [ ] haze\n- [x] sandbags');
  await page.locator('#capture .capture-go').click();
  const card = page.locator('#view-wall .card', { hasText: 'Studio kit' });
  await card.locator('.card-open').click();
  const grow = page.locator('.sheet [data-act="grow"]');
  await grow.click();
  await expect(page.locator('#toast')).toContainText('Every item stays');
  await expect(page.locator('.sheet [data-act="grow"]')).toHaveAttribute('aria-label', 'Sure?');
  await expect(page.locator('.sheet .about b')).toHaveText('A checklist');
  await page.locator('.sheet [data-act="grow"]').click();
  await expect(page.locator('.sheet .about b')).toHaveText('A page');
  await expect(page.locator('#words')).toHaveValue(/haze[\s\S]*sandbags/);
  await page.locator('#toast .toast-act', { hasText: 'Undo' }).click();
  await expect(page.locator('.sheet .about b')).toHaveText('A checklist');
  await expect(page.locator('.sheet .checklist .tick')).toHaveCount(2);
  await expect(card.locator('.card-foot > span').first()).toHaveText('1 of 2 done');
  expect(problems).toEqual([]);
});

test('Grow armed, then any other press: nothing changes', async ({ page }) => {
  await page.goto('/');
  await page.locator('#capture-text').fill('Light ideas\n- [ ] bounce');
  await page.locator('#capture .capture-go').click();
  await page.locator('#view-wall .card', { hasText: 'Light ideas' }).locator('.card-open').click();
  const kind = await page.locator('.sheet .about b').innerText();
  await page.locator('.sheet [data-act="grow"]').click();
  await page.locator('.sheet [data-act="pin"]').click();
  await expect(page.locator('.sheet [data-act="grow"]')).toHaveAttribute('aria-label', 'Grow');
  await expect(page.locator('.sheet .about b')).toHaveText(`${kind}, pinned`);
});
