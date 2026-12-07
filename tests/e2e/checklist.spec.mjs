// TICKED ITEMS FOLD AWAY in an open checklist, leave the card on the wall, and come back when unticked.
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

test('ticked items fold away: under the list in a closed "done" group, off the card, and they come back', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await page.locator('#capture-text').fill('Gaffer kit\n- [ ] tape\n- [ ] clamps\n- [ ] sandbags');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  const card = page.locator('#view-wall .card', { hasText: 'Gaffer kit' });
  await card.locator('.card-open').click();
  const sheet = page.locator('.sheet');
  await sheet.locator('.checklist li', { has: page.locator('textarea:text-is("clamps")') }).locator('.tick').click();
  const group = sheet.locator('details.ticked');
  await expect(group.locator('summary')).toHaveText('1 done');
  await expect(group).not.toHaveAttribute('open', '');
  await expect(sheet.locator('textarea:text-is("clamps")')).toBeHidden();
  await expect(sheet.locator('.items > .checklist .item-words[data-line]')).toHaveCount(2);
  await expect(card.locator('.card-items .item')).toHaveCount(2);
  await expect(card.locator('.card-foot > span').first()).toHaveText('1 of 3 done');
  await group.locator('summary').click();
  await expect(sheet.locator('textarea:text-is("clamps")')).toBeVisible();
  await sheet.locator('.checklist li', { has: page.locator('textarea:text-is("tape")') }).locator('.tick').click();
  await expect(group.locator('summary')).toHaveText('2 done');
  await expect(sheet.locator('details.ticked')).toHaveAttribute('open', ''); // stays open as he left it
  await sheet.locator('details.ticked li', { has: page.locator('textarea:text-is("clamps")') }).locator('.tick').click();
  await expect(sheet.locator('.items > .checklist textarea:text-is("clamps")')).toBeVisible();
  await expect(card.locator('.card-foot > span').first()).toHaveText('1 of 3 done');
  await page.locator('[data-act="close"]').click();
  expect(problems).toEqual([]);
});
