// Finding a note again and putting it on the right shelf (2026-12-24): a search takes in the archive and says where each
// note is, leaves with him, and draws only the first ones; a title counts for the shelf, and his own moves teach it.
import { test, expect } from '@playwright/test';
import { jot, jotTitled, press, started } from './_helpers.mjs';

const card = (page, words) => page.locator('#view-wall .card', { hasText: words });
const add = (page, notes) => page.evaluate(async (list) => {
  for (const scrap of list) await fetch('./api/save', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ scrap }) });
}, notes);
const note = (n, more) => ({ id: `20261201-1000${String(n % 60).padStart(2, '0')}-t${String(n).padStart(3, '2')}`, made: '2026-12-20T10:00:00.000Z', changed: '2026-12-20T10:00:00.000Z', kind: 'note', shelf: 'Ideas', sortedBy: 'app', became: [], from: 'mac', ...more });
const find = async (page, words) => { if (await page.locator('#find').isHidden()) await page.locator('#search-btn').click(); await page.locator('#find-text').fill(words); };

test('a search finds archived notes and notes in projects, and says where they are', async ({ page }) => {
  await page.goto('/');
  await started(page);
  const hub = note(1, { kind: 'project', title: 'Made-up harbor', text: '' });
  await add(page, [hub, note(2, { text: 'zebra one, on the wall' }), note(3, { text: 'zebra two, inside', project: hub.id }), note(4, { text: 'zebra three, put away', archived: '2026-12-21T10:00:00.000Z' })]);
  await page.reload();
  await started(page);
  await find(page, 'zebra');
  await expect(page.locator('.wall-note')).toHaveText('3 notes match what you typed.');
  await expect(card(page, 'zebra two').locator('.card-foot')).toContainText('in Made-up harbor');
  await expect(page.locator('[aria-label="Archived"] .card')).toContainText('zebra three');
  // Going into the project leaves the search behind (it looked empty before, still searching).
  await find(page, 'harbor');
  await page.locator('.folder', { hasText: 'Made-up harbor' }).locator('.card-open').click();
  await expect(card(page, 'zebra two')).toBeVisible();
  await expect(page.locator('#find')).toBeHidden();
  await page.locator('[data-proj="back"]').click();
  await expect(card(page, 'zebra one')).toBeVisible();
});

test('a search with many answers draws the first ones, then more on a press', async ({ page }) => {
  await page.goto('/');
  await started(page);
  await add(page, Array.from({ length: 70 }, (_, i) => note(i + 100, { id: `20261201-10${String(Math.floor(i / 60)).padStart(2, '0')}${String(i % 60).padStart(2, '0')}-many`, text: `quokka number ${i}` })));
  await page.reload();
  await started(page);
  await find(page, 'quokka');
  await expect(page.locator('.wall-note')).toHaveText('70 notes match what you typed.');
  await expect(page.locator('#view-wall .card')).toHaveCount(60);
  await page.locator('[data-found-more]').click();
  await expect(page.locator('#view-wall .card')).toHaveCount(70);
  await expect(page.locator('[data-found-more]')).toHaveCount(0);
});

test('a title counts for the shelf, an edit that moves an open note says so, and his moves teach the rules', async ({ page }) => {
  await page.goto('/');
  await started(page);
  await jotTitled(page, 'Invoice for Kettle', '1850');
  await expect(page.locator('#toast')).toContainText('Clients & calls');
  await jot(page, 'Made-up: a quiet room');
  await card(page, 'a quiet room').first().locator('.card-open').click();
  await page.locator('.sheet #words').fill('Made-up: a quiet room for the newsletter');
  await expect(page.locator('.sheet .shelf-btn')).toContainText('Writing');
  await expect(page.locator('#toast')).toContainText('Now on Writing.');
  await press(page, 'close');
  for (const words of ['Ophelia on the stairs', 'ask Ophelia again']) {
    await jot(page, words);
    await card(page, words).first().locator('.card-open').click();
    await page.locator('.sheet .shelf-btn').click();
    await page.locator('.sheet [data-shelf="Shoots & looks"]').click();
    await expect(page.locator('#toast')).toContainText('Moved to Shoots & looks.');
    await press(page, 'close');
  }
  await jot(page, 'Ophelia in the rain');
  await expect(page.locator('#toast')).toContainText('Kept, on Shoots & looks.');
});
