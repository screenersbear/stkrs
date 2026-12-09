// Archive (Starky, 2026-12-06: "add an archive option"): a note leaves the wall but is kept; Options opens the archive,
// where Restore puts it back on the wall.
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

test('archive a note, find it in the archive from Options, and restore it', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await page.locator('#capture-text').fill('Put this one away');
  await page.locator('#capture-text').press('Enter');
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  const card = page.locator('#view-wall .card', { hasText: 'Put this one away' });
  await card.locator('.card-open').click();
  await page.locator('.sheet [data-act="archive"]').click();
  await page.locator('.ask [data-ask="yes"]').click(); // the filing note can stay empty
  await expect(page.locator('.toast')).toContainText('Archived.');
  await expect(card).toHaveCount(0);

  await page.locator('#settings-btn').click();
  await expect(page.locator('.sheet')).toContainText('3 notes put away, kept in your files.'); // with the two made-up notes checked off before
  await page.locator('.sheet [data-act="archive"]').click();
  await expect(page.locator('#view-wall .wall-note')).toContainText('The archive');
  await expect(page.locator('#view-wall .card')).toHaveCount(3);
  await expect(card).toHaveCount(1);

  await card.locator('.card-open').click();
  await page.locator('.sheet [data-act="restore"]').click();
  await expect(page.locator('.sheet [data-act="archive"]')).toBeVisible();
  await page.locator('.sheet [data-act="close"]').first().click();
  await expect(card).toHaveCount(0); // out of the archive
  await page.locator('#view-wall .wall-note [data-filter=""]').click();
  await expect(page.locator('#view-wall .wall-note')).toHaveCount(0);
  await expect(card).toHaveCount(1);
  expect(problems).toEqual([]);
});

// Archive asks for a note to file it with (Starky, 2026-12-07), in a popup in the middle; the note stays with it
// after Restore, and Not now leaves it on the wall.
test('archive with a filing note: kept in the archive and after Restore; Not now changes nothing', async ({ page }) => {
  await page.goto('/');
  await page.locator('#capture-text').fill('A made-up idea to file');
  await page.locator('#capture-text').press('Enter');
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  const card = page.locator('#view-wall .card', { hasText: 'A made-up idea to file' });
  await card.locator('.card-open').click();
  await page.locator('.sheet [data-act="archive"]').click();
  await page.locator('.ask [data-ask="no"]').click();
  await expect(page.locator('.ask')).toHaveCount(0);
  await expect(page.locator('.sheet')).toBeVisible();
  await page.locator('.sheet [data-act="archive"]').click();
  const popup = page.locator('.ask');
  await expect(popup).toContainText('Archive this note?');
  await expect(popup.locator('[data-choice]').first()).toBeFocused(); // the rings first, so the phone's keyboard stays down
  await page.locator('#ask-text').fill('Made-up reason: the shoot happened');
  await popup.locator('[data-ask="yes"]').click();
  await expect(card).toHaveCount(0);
  await page.locator('#settings-btn').click();
  await page.locator('.sheet [data-act="archive"]').click();
  await card.locator('.card-open').click();
  await expect(page.locator('.sheet .filed')).toContainText('Made-up reason: the shoot happened');
  await page.locator('.sheet [data-act="restore"]').click();
  await expect(page.locator('.sheet .filed')).toContainText('Made-up reason: the shoot happened');
  await page.reload();
  await page.locator('#view-wall .card', { hasText: 'A made-up idea to file' }).locator('.card-open').click();
  await expect(page.locator('.sheet .filed')).toContainText('Made-up reason: the shoot happened');
  // Archived again, the box starts with the note he left before.
  await page.locator('.sheet [data-act="archive"]').click();
  await expect(page.locator('#ask-text')).toHaveValue('Made-up reason: the shoot happened');
  await page.keyboard.press('Escape');
});

test('Bin: the first press turns it to Sure?, with no line at the bottom; the second throws it away', async ({ page }) => {
  await page.goto('/');
  await page.locator('#capture-text').fill('A made-up note to bin');
  await page.locator('#capture-text').press('Enter');
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  const card = page.locator('#view-wall .card', { hasText: 'A made-up note to bin' });
  await card.locator('.card-open').click();
  await page.locator('.sheet [data-act="bin"]').click();
  await expect(page.locator('.sheet [data-act="bin"]')).toHaveAttribute('data-armed', 'true');
  await expect(page.locator('#toast')).not.toContainText('Press again');
  await page.locator('.sheet [data-act="bin"]').click();
  await expect(card).toHaveCount(0);
});

// One way to close (Starky, 2026-12-07, handoff item 8C): Archive asks what it became, where it went and for a file;
// a note checked off with the old Done button is in the archive and Routes, and Restore brings it back.
const sheetFile = { name: 'made-up call sheet.txt', mimeType: 'text/plain', buffer: Buffer.from('Made-up call sheet\n') };
for (const where of ['/', '/?phone']) {
  test(`${where}: Archive keeps what it became, where it went and a file; Routes shows it`, async ({ page }) => {
    await page.goto(where);
    await page.locator('#capture-text').fill('A made-up idea that became a post');
    await page.locator('#capture .capture-go').click();
    await page.locator('.ask [data-ask="no"]').click(); // no title for this one
    const card = page.locator('#view-wall .card', { hasText: 'A made-up idea that became a post' });
    await card.locator('.card-open').click();
    await page.locator('.sheet [data-act="archive"]').click();
    const popup = page.locator('.ask');
    await expect(popup.locator('.ask-sh')).toHaveText(['What did it become?', 'Where did it go?']);
    await popup.locator('[data-choice="post"]').click();
    await expect(popup.locator('[data-choice="post"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#ask-text').fill('Made-up: on the site');
    await popup.locator('.ask-file-pick').setInputFiles([sheetFile]);
    await expect(popup.locator('.ask-chip')).toHaveText(['made-up call sheet.txt×']);
    await popup.locator('[data-ask="yes"]').click();
    await expect(card).toHaveCount(0);
    await page.locator('.tab[data-view="routes"]').click();
    await page.locator('#view-routes .route-row', { hasText: 'A made-up idea that became a post' }).click();
    await expect(page.locator('.sheet .phase-picked')).toHaveText('Post');
    await page.locator('.sheet [data-act="phase"]').click(); // Next phase is folded to one line until pressed
    await expect(page.locator('.sheet [data-became="post"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.sheet .filed')).toContainText('Made-up: on the site');
    await expect(page.locator('.sheet .note-file .file-open')).toHaveText('made-up-call-sheet.txt');
    await expect(page.locator('.sheet [data-act="restore"]')).toBeVisible();
  });
}

test('a note checked off before is in Routes and the archive, and Restore puts it back on the wall', async ({ page }) => {
  await page.goto('/');
  await page.locator('.tab[data-view="routes"]').click();
  const old = page.locator('#view-routes .route-row', { hasText: 'Casting: need two actors' });
  await expect(old).toHaveCount(1);
  await old.click();
  await expect(page.locator('.sheet [data-act="moved"]')).toHaveCount(0);
  await page.locator('.sheet [data-act="restore"]').click();
  await expect(page.locator('#toast')).toContainText('Back on the wall.');
  await page.locator('.sheet [data-act="close"]').first().click();
  await page.locator('.tab[data-view="wall"]').click();
  await expect(page.locator('#view-wall .card', { hasText: 'Casting: need two actors' })).toHaveCount(1);
});
