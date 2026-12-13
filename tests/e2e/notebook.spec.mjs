// A PROJECT'S NOTEBOOK (handoff item 9B): the Wall / Notebook switch in the project's head, remembered per project; the
// pages as a list with "Stickers · not pages yet" under them. On the Mac the page opens beside the list and New page
// asks for its title; on the phone the jot bar makes a page and a page opens full screen. Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

const folder = (page) => page.locator('#view-wall .folder:not(.folder-new)');

// Puts a note from the made-up wall into a new project (Move, then New project) and opens that project.
async function intoProject(page, words) {
  await page.locator('#view-wall .card', { hasText: words }).locator('.card-open').click();
  await page.locator('.sheet .acts [data-act="move"]').click();
  await page.locator('.sheet [data-into="new"]').click();
  await page.locator('.sheet [data-act="close"]').first().click();
  await folder(page).locator('.card-open').click();
  await expect(page.locator('#project-head')).toBeVisible();
}

test('Mac: the notebook lists the pages, opens the first beside the list, and New page makes another', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await intoProject(page, 'Manifesto lines');
  await expect(page.locator('.nb-tab[data-nb="wall"]')).toHaveAttribute('aria-pressed', 'true'); // a project opens on its wall
  await page.locator('.nb-tab[data-nb="notebook"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-book', 'notebook');
  await expect(page.locator('#capture')).toBeHidden(); // New page is in the list instead
  await expect(page.locator('.nb-page')).toHaveCount(1);
  await expect(page.locator('.nb-page.open b')).toHaveText('Manifesto lines');
  const docked = page.locator('.nb-sheet .sheet.docked');
  await expect(docked).toBeVisible();
  await expect(docked.locator('.head-project')).toHaveText(/^Manifesto lines/);
  await expect(page.locator('.sheet-back')).toHaveCount(0); // no dimmed wall behind a docked page
  await page.locator('[data-new-page]').click();
  await page.keyboard.type('Made-up second page');
  await page.keyboard.press('Enter');
  await expect(page.locator('.nb-page')).toHaveCount(2);
  await expect(page.locator('.nb-page.open b')).toHaveText('Made-up second page');
  await page.reload();
  await folder(page).locator('.card-open').click();
  await expect(page.locator('.nb-tab[data-nb="notebook"]')).toHaveAttribute('aria-pressed', 'true'); // remembered for this project
  await expect(page.locator('.nb-page')).toHaveCount(2);
  await page.locator('.nb-tab[data-nb="wall"]').click();
  await expect(page.locator('.nb-sheet')).toHaveCount(0);
  await expect(page.locator('#view-wall .card')).toHaveCount(2);
  await expect(page.locator('#capture')).toBeVisible();
  await page.locator('.nb-tab[data-nb="notebook"]').click();
  await page.locator('[data-proj="back"]').click(); // Back works from the notebook too
  await expect(page.locator('#project-head')).toBeHidden();
  await expect(page.locator('html')).not.toHaveAttribute('data-book', /./);
  await expect(page.locator('.nb-sheet')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('Mac: stickers sit under the pages and open beside the list', async ({ page }) => {
  await page.goto('/');
  await intoProject(page, 'What if the hub had a lounge');
  await page.locator('.nb-tab[data-nb="notebook"]').click();
  await expect(page.locator('.nb-empty')).toContainText('No pages yet. Press New page to start one');
  await expect(page.locator('.nb-index .sh').nth(1)).toHaveText('Stickers · not pages yet');
  await page.locator('.nb-sticker').click();
  await expect(page.locator('.nb-sheet .sheet.docked')).toContainText('What if the hub had a lounge');
});

// Starky, 2026-12-10: "turned a sticker into a page, and nothing appeared in that notebook section". The grown page
// stays in the project, so it is listed under Pages and also on the project's wall, never on the main wall.
test('Mac: Grow on a sticker in the notebook lists the new page under Pages', async ({ page }) => {
  await page.goto('/');
  await intoProject(page, 'What if the hub had a lounge');
  await page.locator('.nb-tab[data-nb="notebook"]').click();
  await expect(page.locator('.nb-page')).toHaveCount(0);
  await page.locator('.nb-sticker').click();
  await page.locator('.nb-sheet [data-act="grow"]').click();
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('.nb-page')).toHaveCount(1);
  await expect(page.locator('.nb-page b')).toHaveText(/What if the hub had a lounge/);
  await expect(page.locator('.nb-sticker')).toHaveCount(1); // the note stays a sticker
  await page.locator('.nb-tab[data-nb="wall"]').click();
  await expect(page.locator('#view-wall .card')).toHaveCount(2);
  await page.locator('[data-proj="back"]').click();
  await expect(page.locator('#view-wall .card[data-grew]')).toHaveCount(0); // not on the main wall
});

test('Phone: the jot bar makes a page, and a page opens full screen with Add an update at the foot of its Log tab', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/?phone');
  await page.locator('[data-new-project]').click();
  await page.keyboard.type('Made-up project');
  await page.keyboard.press('Enter');
  await page.locator('.nb-tab[data-nb="notebook"]').click();
  await expect(page.locator('.nb-empty')).toContainText('No pages yet. Type above to start one');
  await expect(page.locator('[data-new-page]')).toHaveCount(0);
  await expect(page.locator('#capture-text')).toHaveAttribute('placeholder', 'New page');
  const switchBox = await page.locator('.nb-switch').boundingBox();
  const barBox = await page.locator('#capture').boundingBox();
  expect(switchBox.y + switchBox.height).toBeLessThanOrEqual(barBox.y); // the switch row never covers the jot bar
  await page.locator('#capture-text').fill('Made-up: words for a first page');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click();
  await expect(page.locator('.nb-page')).toHaveCount(1);
  await page.locator('.nb-page').click();
  const sheet = page.locator('.sheet.show');
  await expect(sheet).not.toHaveClass(/docked/);
  await expect(sheet.locator('.head-project')).toHaveText('Made-up project');
  await expect(sheet.locator(':scope > .log-add')).toBeHidden(); // handoff 11: the bar lives with the log only
  await sheet.locator('[data-page-tab="log"]').click();
  await expect(sheet.locator(':scope > .log-add')).toBeVisible(); // pinned at the foot of the Log tab
  expect(problems).toEqual([]);
});

test('Mac: a page docked in a project gets Writing / Log tabs; the Stages column stays; an update shows in its stage', async ({ page, baseURL }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the Mac notebook dock needs a wide window');
  const problems = watch(page, new URL(baseURL).origin);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.locator('[data-new-project]').click();
  await page.keyboard.type('Made-up tabs project');
  await page.keyboard.press('Enter');
  await page.locator('#capture-text').fill(`Made-up long page\n${'Made-up line of writing.\n'.repeat(60)}`);
  await page.locator('#capture .jot-page').click();
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click();
  await page.locator('.nb-tab[data-nb="notebook"]').click();
  await page.locator('.nb-page').first().click();
  const sheet = page.locator('.nb-sheet .sheet.docked');
  await expect(sheet.locator('.trail')).toBeVisible(); // the phase path stays above the tabs
  await expect(sheet.locator('[data-page-tab="words"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(sheet.locator('.page-main')).toBeVisible();
  await expect(sheet.locator('.page-log')).toBeHidden(); // the writing alone, no log or bar under it
  await expect(page.locator('#plog .stage-col')).toBeVisible();
  await expect(page.locator('#plog-words')).toHaveAttribute('placeholder', 'Add a project update');
  const body = sheet.locator('.sheet-body');
  await body.evaluate((el) => { el.scrollTop = 300; });
  const at = await body.evaluate((el) => el.scrollTop);
  expect(at).toBeGreaterThan(100);
  await sheet.locator('[data-page-tab="log"]').click();
  await expect(sheet.locator('.page-main')).toBeHidden();
  const words = sheet.locator('#log-words');
  await expect(words).toHaveAttribute('placeholder', 'Add an update to this page');
  const log = await sheet.locator('.page-log').boundingBox();
  expect(log.width).toBeLessThanOrEqual(561); // a reading column
  await words.fill('Made-up: tabs update');
  await words.press('Enter');
  await expect(sheet.locator('[data-page-tab="log"]')).toHaveText('Log · 1');
  await expect(page.locator('#plog .sc-stage.now')).toContainText('Made-up: tabs update'); // in the current stage
  await expect(page.locator('#plog .stage-col')).toBeVisible();
  await sheet.locator('[data-page-tab="words"]').click();
  await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBeGreaterThan(at - 2); // back where the writing was
  expect(problems).toEqual([]);
});
