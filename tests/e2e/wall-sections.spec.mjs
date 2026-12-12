// THE CALMER WALL (handoff item 9A; mockups 06, 07, 11 and 12 of 2026-12-08): washed cards, the Projects row, the last
// 2 weeks as cards and Earlier as rows, a nearly finished checklist as one line, and a picked shelf's heading.
// The demo's notes are made-up and dated back from now (engine/demo.mjs).
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

test('the last 2 weeks as cards, Earlier as rows; a row opens the note, and changing it brings it back up', async ({ page, baseURL }, info) => {
  test.skip(info.project.name === 'iphone', 'the demo notes are on the Mac; the phone starts empty');
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await expect(page.locator('#view-wall .project-row .sh')).toHaveText('Projects');
  await expect(page.locator('#view-wall .card-group[aria-label="Loose"] > .sh')).toHaveText('Loose · last 2 weeks');
  const earlier = page.locator('#view-wall .earlier');
  await expect(earlier.locator('.sh')).toHaveText('Earlier · 2');
  await expect(earlier.locator('.card-row')).toHaveCount(2);
  await expect(earlier.locator('.card-row').first()).toContainText('Book list'); // the newer of the two first
  await expect(earlier.locator('.card-row .row-date').first()).toHaveText(/^\d{1,2} [A-Z][a-z]{2}$/);
  await expect(page.locator('#view-wall .card-group[aria-label="Loose"] .card', { hasText: 'Lens hire' })).toHaveCount(0);
  await earlier.locator('.card-row', { hasText: 'Lens hire' }).click();
  await expect(page.locator('.sheet')).toBeVisible();
  await page.keyboard.press('End');
  await page.keyboard.type(' (made-up)');
  await page.locator('.sheet [data-act="close"]').first().click();
  await expect(page.locator('#view-wall .card-group[aria-label="Loose"] .card', { hasText: 'Lens hire' })).toHaveCount(1);
  await expect(earlier.locator('.sh')).toHaveText('Earlier · 1');
  expect(problems).toEqual([]);
});

test('cards are washed in their shelf colour; a nearly finished checklist is one line with what is left', async ({ page }, info) => {
  test.skip(info.project.name === 'iphone', 'the demo notes are on the Mac; the phone starts empty');
  await page.goto('/');
  const card = page.locator('#view-wall .card-group[aria-label="Loose"] .card:not(.card-nearly)').first();
  const shelf = await card.getAttribute('style');
  expect(shelf).toMatch(/--shelf: #[0-9A-F]{6}/);
  await expect(card).not.toHaveCSS('background-color', 'rgb(255, 255, 255)');
  const nearly = page.locator('#view-wall .card-nearly', { hasText: 'Studio move' });
  await expect(nearly).toHaveCount(1);
  await expect(nearly.locator('.row-date')).toHaveText('1 to go');
  await nearly.click();
  await expect(page.locator('.sheet .checklist li')).not.toHaveCount(0); // it opens whole
});

test('a shelf picked: its name heads the list, the Projects row hides, All shelves clears it', async ({ page }, info) => {
  const phone = info.project.name === 'iphone';
  await page.goto(phone ? '/?phone' : '/');
  if (phone) {
    await page.locator('#capture-text').fill('Made-up: a reel of the fog');
    await page.locator('#capture .capture-go').click();
    await page.locator('.ask [data-ask="no"]').click();
  }
  const card = page.locator('#view-wall .card-group[aria-label="Loose"] .card').first();
  const shelf = await card.getAttribute('data-shelf');
  await page.locator(`#side [data-filter="${shelf}"]:visible`).click(); // a ring on the phone, the shelf list on the Mac
  await expect(page.locator('#view-wall .shelf-head b')).toHaveText(shelf);
  await expect(page.locator('#view-wall .shelf-head .sh').first()).toHaveText(/^Shelf · \d+ loose$/);
  await expect(page.locator('#view-wall .project-row')).toHaveCount(0);
  if (phone) await expect(page.locator(`.ring-pick:not([data-filter="${shelf}"])`).first()).toHaveCSS('opacity', '0.28');
  await page.locator('#view-wall .shelf-head-clear').click();
  await expect(page.locator('#view-wall .shelf-head')).toHaveCount(0);
  await expect(page.locator('#view-wall .project-row')).toHaveCount(1);
  if (phone) await expect(page.locator('.ring-pick').first()).toHaveCSS('opacity', '1');
});

test('the phone: folders two across, and New project ends the row', async ({ page }, info) => {
  test.skip(info.project.name !== 'iphone', 'the phone layout');
  await page.goto('/?phone');
  await page.locator('#capture-text').fill('Made-up: a folder for this');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click();
  await page.locator('#view-wall [data-new-project]').click();
  await page.keyboard.type('Made-up winter');
  await page.keyboard.press('Enter');
  await page.locator('[data-proj="back"]').click();
  const folders = page.locator('#view-wall .folders > *');
  await expect(folders).toHaveCount(2);
  const [a, b] = [await folders.nth(0).boundingBox(), await folders.nth(1).boundingBox()];
  expect(Math.abs(a.y - b.y)).toBeLessThan(2); // side by side
  expect(b.x).toBeGreaterThan(a.x + a.width);
  await expect(folders.last()).toHaveClass(/folder-new/);
});
