// A PROJECT'S NOTEBOOK (handoff item 9B): the Wall / Notebook switch in the project's head, remembered per project; the
// pages as a list with "Stickers · not pages yet" under them. On the Mac the page opens beside the list and New page
// asks for its title; on the phone the jot bar makes a page and a page opens full screen. Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot, press, logReady } from './_helpers.mjs';

// A Mac window wide enough for a page beside the list (a narrower one opens it over the window: small-notebook.spec).
test.use({ viewport: { width: 1440, height: 900 } });

const folder = (page) => page.locator('#view-wall .folder:not(.folder-new)');

// Puts a note from the made-up wall into a new project (Move, then New project) and opens that project.
async function intoProject(page, words) {
  await page.locator('#view-wall .card', { hasText: words }).locator('.card-open').click();
  await page.locator('.sheet .acts [data-act="move"]').click();
  await page.locator('.sheet [data-into="new"]').click();
  await page.locator('.ask .ask-name').click(); // it asks for the name: the note's own title
  await page.locator('.ask [data-ask="yes"]').click(); // it asks first (2026-12-21)
  await page.locator('[data-proj="back"]').click(); // it opened the new project (handoff 22): back to the main wall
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

// Starky, 2026-12-10: "turned a sticker into a page, and nothing appeared in that notebook section". Since handoff 21
// Page turns the sticker itself into a page: it stays in the project, listed under Pages, never on the main wall.
test('Mac: Page on a sticker in the notebook lists it under Pages', async ({ page }) => {
  await page.goto('/');
  await intoProject(page, 'What if the hub had a lounge');
  await page.locator('.nb-tab[data-nb="notebook"]').click();
  await expect(page.locator('.nb-page')).toHaveCount(0);
  await page.locator('.nb-sticker').click();
  await press(page, 'grow', '.nb-sheet');
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('.nb-page')).toHaveCount(1);
  await expect(page.locator('.nb-page b')).toHaveText(/What if the hub had a lounge/);
  await expect(page.locator('.nb-sticker')).toHaveCount(0); // the sticker is that page now
  await page.locator('.nb-tab[data-nb="wall"]').click();
  await expect(page.locator('#view-wall .card')).toHaveCount(1); // no second card
  await page.locator('[data-proj="back"]').click();
  await expect(page.locator('#view-wall .card:not(.folder)', { hasText: 'What if the hub had a lounge' })).toHaveCount(0); // not on the main wall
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
  await expect(page.locator('#jot-title')).toHaveAttribute('placeholder', 'New page'); // the phone's bar at rest is its title line
  const switchBox = await page.locator('.nb-switch').boundingBox();
  const barBox = await page.locator('#capture').boundingBox();
  expect(switchBox.y + switchBox.height).toBeLessThanOrEqual(barBox.y); // the switch row never covers the jot bar
  await jot(page, 'Made-up: words for a first page');
  await expect(page.locator('.nb-page')).toHaveCount(1);
  await page.locator('.nb-page').click();
  const sheet = page.locator('.sheet.show');
  await expect(sheet).not.toHaveClass(/docked/);
  await expect(sheet.locator('.head-project')).toHaveText('Made-up project');
  await expect(sheet.locator(':scope > .log-add')).toBeHidden(); // handoff 11: the bar lives with the log only
  await expect(sheet.locator('.page-tabs')).toHaveCount(0); // handoff 22: a new page is just writing
  await sheet.locator('.acts [data-act="update"]').click(); // Update starts its log, on the Log tab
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
  await jot(page, `Made-up long page\n${'Made-up line of writing.\n'.repeat(60)}`, { asPage: true });
  await page.locator('.nb-tab[data-nb="notebook"]').click();
  await page.locator('.nb-page').first().click();
  const sheet = page.locator('.nb-sheet .sheet.docked');
  await expect(sheet.locator('.page-tabs')).toHaveCount(0); // handoff 22: no tabs until it has a log
  await sheet.locator('.acts [data-act="update"]').click(); // Update starts one, on the Log tab
  await logReady(page);
  await sheet.locator('#log-words').fill('Made-up: first update');
  await sheet.locator('#log-words').press('Enter');
  await expect(sheet.locator('[data-page-tab="log"]')).toHaveText('Log · 1');
  await sheet.locator('[data-page-tab="words"]').click();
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
  await expect(sheet.locator('[data-page-tab="log"]')).toHaveText('Log · 2');
  await expect(page.locator('#plog .sc-stage.now')).toContainText('Made-up: tabs update'); // in the current stage
  await expect(page.locator('#plog .stage-col')).toBeVisible();
  await sheet.locator('[data-page-tab="words"]').click();
  await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBeGreaterThan(at - 2); // back where the writing was
  expect(problems).toEqual([]);
});
