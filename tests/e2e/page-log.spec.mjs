// A PAGE'S LOG (handoff item 8B; the 03-page-log mockup): dated updates on a page, newest first, each with words,
// photos and files; Grow and a picked phase write their own lines; a ring plus on the card adds one from the wall.
// Made-up pages and files only.
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

const sheet = { name: 'made-up shot list.txt', mimeType: 'text/plain', buffer: Buffer.from('Made-up shot list\n') };
// Where the log has its own tab at the top (a narrow screen), Log shows it.
const showLog = async (page) => {
  const tab = page.locator('.sheet [data-page-tab="log"]');
  if (await tab.isVisible()) await tab.click();
};
const openManifesto = async (page) => {
  await page.locator('#view-wall .card', { hasText: 'Manifesto lines' }).locator('.card-open').click();
  await expect(page.locator('.sheet .page-cols')).toBeAttached();
  await showLog(page);
  return page.locator('.sheet .page-log');
};

for (const where of ['/']) { // both projects: the Mac and the phone
  test(`${where}: an update is kept with its date and file, changed, and x'd out after the popup asks`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    const log = await openManifesto(page);
    await expect(log.locator('.sh')).toHaveText('Log · 0 updates');
    await log.locator('.log-file-pick').setInputFiles([sheet]);
    await expect(log.locator('.log-picked')).toContainText('made-up shot list.txt');
    await log.locator('#log-words').fill('Made-up: tried the opening line on the team');
    await log.locator('#log-words').press('Enter');
    await expect(log.locator('.sh')).toHaveText('Log · 1 update');
    const entry = log.locator('.log-entry:not(.app)').first();
    await expect(entry.locator('.log-text')).toHaveValue('Made-up: tried the opening line on the team');
    await expect(entry.locator('.log-when')).toHaveText(/^\d{1,2} [A-Z][a-z]{2} · \d{1,2}:\d{2}$/);
    await expect(entry.locator('.log-file')).toContainText('shot-list.txt');
    await expect(log.locator('#log-words')).toHaveValue('');
    await entry.locator('.log-text').fill('Made-up: the team liked it');
    await entry.locator('.log-text').blur();
    await page.locator('.sheet [data-act="close"]').click();
    const card = page.locator('#view-wall .card', { hasText: 'Manifesto lines' });
    await expect(card.locator('.card-foot > span').first()).toHaveText('Page · 1 update');
    await page.reload();
    await openManifesto(page);
    const kept = page.locator('.sheet .log-entry:not(.app)').first();
    await expect(kept.locator('.log-text')).toHaveValue('Made-up: the team liked it');
    await kept.locator('[data-log="drop"]').click();
    await expect(page.locator('.ask')).toContainText('Remove this update?');
    await page.locator('.ask [data-ask="no"]').click(); // Keep it: nothing goes
    await expect(page.locator('.sheet .log-entry:not(.app)')).toHaveCount(1);
    await kept.locator('[data-log="drop"]').click();
    await page.locator('.ask [data-ask="yes"]').click();
    await expect(page.locator('.sheet .log-entry:not(.app)')).toHaveCount(0);
    await expect(page.locator('.sheet .page-log .sh')).toHaveText('Log · 0 updates');
    expect(problems).toEqual([]);
  });
}

test('Shift-Return makes a new line in an update; Return keeps it', async ({ page }) => {
  await page.goto('/');
  const log = await openManifesto(page);
  await log.locator('#log-words').fill('Made-up first line');
  await log.locator('#log-words').press('Shift+Enter');
  await log.locator('#log-words').pressSequentially('second line');
  await log.locator('#log-words').press('Enter');
  await expect(log.locator('.log-entry:not(.app) .log-text')).toHaveValue('Made-up first line\nsecond line');
});

test('the ring plus on a page card adds an update from the wall', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('#view-wall .card', { hasText: 'Manifesto lines' });
  await expect(page.locator('#view-wall .card', { hasText: 'Call with Nadia' }).locator('.card-log-add')).toHaveCount(0); // a note has none
  const box = await card.boundingBox();
  const plus = await card.locator('.card-log-add').boundingBox();
  expect(plus.x).toBeGreaterThanOrEqual(box.x); // in the card's own corner, not loose on the wall
  expect(plus.y + plus.height).toBeLessThanOrEqual(box.y + box.height + 1);
  await card.locator('.card-log-add').click();
  await card.locator('.card-log .log-go').click({ timeout: 3000 }); // its own plus is never covered; empty, it closes the line
  await expect(card.locator('.card-log')).toHaveCount(0);
  await card.locator('.card-log-add').click();
  await card.locator('.card-log-words').fill('Made-up: quick word from the wall');
  await card.locator('.card-log-words').press('Enter');
  await expect(card.locator('.card-foot > span').first()).toHaveText('Page · 1 update');
  await openManifesto(page);
  await expect(page.locator('.sheet .log-entry:not(.app) .log-text').first()).toHaveValue('Made-up: quick word from the wall');
});

test('Grow starts the log with where the page came from; a picked phase writes a line', async ({ page }) => {
  await page.goto('/');
  await page.locator('#capture-text').fill('Made-up mood board idea');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  await expect(page.locator('.ask')).toHaveCount(0); // the title popup has gone before the next press
  await page.locator('#view-wall .card', { hasText: 'Made-up mood board idea' }).locator('.card-open').click();
  await page.locator('.sheet [data-act="grow"]').click();
  await expect(page.locator('.ask')).toContainText('Grow this note into a page?');
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('.sheet .page-cols')).toBeAttached();
  await showLog(page);
  const app = page.locator('.sheet .log-entry.app');
  await expect(app).toHaveCount(1);
  await expect(app.locator('.log-text')).toHaveValue('Started as a note: Made-up mood board idea');
  await expect(page.locator('.sheet .page-log .sh')).toHaveText('Log · 0 updates');
  await page.locator('.sheet [data-act="phase"]').click(); // Next phase is folded to one line until pressed
  await page.locator('.sheet [data-became="newsletter"]').click();
  await page.locator('.sheet [data-phase-mark]').click(); // on a page a phase asks first (handoff 12): only mark it
  // The new line pops in with the cursor at its end, ready for his own words (Starky, 2026-12-12).
  const line = page.locator('.sheet .log-entry.app').first().locator('.log-text');
  await expect(line).toHaveValue(/^Next phase: /);
  await expect(line).toBeFocused();
  await page.keyboard.type(' Made-up: shoot it Saturday');
  await page.keyboard.press('Enter'); // Return keeps it
  await expect(line).toHaveValue(/^Next phase: .+ Made-up: shoot it Saturday$/);
  await page.reload();
  await page.locator('#view-wall .card[data-grew]', { hasText: 'Made-up mood board idea' }).locator('.card-open').click(); // the page, not the note it grew from (their order on the wall can change)
  await expect(page.locator('.sheet .page-cols')).toBeAttached();
  await showLog(page);
  const kept = page.locator('.sheet .log-entry.app', { has: page.locator('.log-text') }).first();
  await expect(kept.locator('.log-text')).toHaveValue(/Made-up: shoot it Saturday$/);
  // The x asks in the popup before the line goes.
  await kept.locator('[data-log="drop"]').click();
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('.sheet .log-entry.app')).toHaveCount(1);
  await expect(page.locator('.sheet .log-entry.app .log-text')).toHaveValue(/^Started as a note: /);
});

test('a note\'s Next phase heading reads bigger than the small labels; a page shows its phase path instead', async ({ page }) => {
  await page.goto('/');
  await openManifesto(page);
  await expect(page.locator('.sheet .phase-line')).toHaveCount(0); // a page: the path line (handoff 14)
  await expect(page.locator('.sheet .trail .tstop.this')).toContainText('this page');
  await page.locator('.sheet [data-act="close"]').click();
  await page.locator('#capture-text').fill('Made-up heading note');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click();
  await page.locator('#view-wall .card', { hasText: 'Made-up heading note' }).locator('.card-open').click();
  const big = await page.locator('.sheet .phase-line .sh').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const small = await page.locator('.sheet .acts .sh').first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(big).toBeGreaterThanOrEqual(small + 4);
});

test('on the Mac the log sits beside the writing (under it in a narrow window), with no tabs', async ({ page }, info) => {
  await page.goto('/');
  await page.locator('#view-wall .card', { hasText: 'Manifesto lines' }).locator('.card-open').click();
  await page.locator('.sheet').evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished))); // opened all the way
  await expect(page.locator('.sheet .page-tabs')).toBeHidden(); // the tabs are the phone's alone (Starky, 2026-12-13)
  await expect(page.locator('.sheet .page-log')).toBeVisible();
  const main = await page.locator('.sheet .page-main').boundingBox();
  const log = await page.locator('.sheet .page-log').boundingBox();
  if (info.project.name === 'iphone') expect(log.y).toBeGreaterThan(main.y + main.height / 2); // a narrow window: under the writing
  else { expect(log.x).toBeGreaterThan(main.x + main.width / 2); expect(log.y).toBeLessThan(main.y + main.height / 2); } // beside it
});

test('the phone: Writing / Log tabs at the top of a page', async ({ page }) => {
  await page.goto('/?phone');
  await page.locator('#capture-text').fill('Made-up phone page');
  await page.locator('#capture .jot-page').click();
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click();
  await page.locator('#view-wall .card', { hasText: 'Made-up phone page' }).locator('.card-open').click();
  // Starky, 2026-12-12: the log one press away at the top, never a scroll to the bottom.
  await expect(page.locator('.sheet [data-page-tab="words"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.sheet .page-log')).toBeHidden();
  await page.locator('.sheet [data-page-tab="log"]').click();
  await expect(page.locator('.sheet .page-log')).toBeVisible();
  await expect(page.locator('.sheet .page-main')).toBeHidden();
  const tabs = await page.locator('.sheet .page-tabs').boundingBox();
  const log = await page.locator('.sheet .page-log').boundingBox();
  expect(log.y).toBeGreaterThan(tabs.y); // right under the tabs
  expect(log.y).toBeLessThan(tabs.y + 120);
  await page.locator('.sheet [data-page-tab="words"]').click();
  await expect(page.locator('.sheet .page-main')).toBeVisible();
});

test('on the Mac, Move on a page is the whole view: no squashed log strip under it', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the Mac popup only');
  await page.goto('/');
  await page.locator('#view-wall .card', { hasText: 'Manifesto lines' }).locator('.card-open').click();
  await page.locator('.sheet .acts [data-act="move"]').click();
  await expect(page.locator('.sheet .move-panel .start-project')).toBeVisible();
  await expect(page.locator('.sheet .page-cols')).toBeHidden(); // Starky, 2026-12-12: "a weird progress bar on the right"
  await page.locator('.sheet .acts [data-act="move"]').click();
  await expect(page.locator('.sheet .move-panel')).toHaveCount(0);
  await expect(page.locator('.sheet .page-log')).toBeVisible();
});

// Handoff item 11 (the 13-page-update-bar mockup, Starky, 2026-12-12: "yes the mockup is perfect for both").
test('Mac: a page\'s update bar is one line at the top of its log column, never under the writing', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the Mac popup');
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto('/');
  await page.locator('[data-new-project]').click();
  await page.keyboard.type('Made-up bar project');
  await page.keyboard.press('Enter');
  await page.locator('#capture-text').fill('Made-up: a page in a project');
  await page.locator('#capture .jot-page').click();
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click();
  await page.locator('#view-wall .card', { hasText: 'a page in a project' }).locator('.card-open').click();
  const bar = page.locator('.sheet .page-log > .log-add');
  await expect(bar).toBeVisible(); // a page in a project too: no full-width strip at the bottom
  await expect(page.locator('.sheet > .log-add')).toHaveCount(0);
  const barBox = await bar.boundingBox();
  const log = await page.locator('.sheet .page-log').boundingBox();
  const head = await page.locator('.sheet .page-log > .sh').boundingBox();
  expect(barBox.height).toBeLessThanOrEqual(48); // one line
  expect(barBox.y).toBeGreaterThan(head.y); // under "Log · N updates"
  expect(barBox.x).toBeGreaterThanOrEqual(log.x); // the column's width
  const ring = await bar.locator('.log-go').boundingBox();
  expect(Math.round(ring.width)).toBe(32);
  const acts = await page.locator('.sheet > .acts').boundingBox();
  expect(barBox.y + barBox.height).toBeLessThan(acts.y); // the buttons keep the bottom row
  // A long update typed in the narrow bar wraps inside it and is kept whole.
  const long = 'Made-up: a long update that runs on well past the width of the narrow column so it has to wrap';
  await bar.locator('#log-words').fill(long);
  await bar.locator('#log-words').press('Enter');
  await expect(page.locator('.sheet .log-entry:not(.app) .log-text').first()).toHaveValue(long);
});

test('phone: no bar on the Writing tab; on the Log tab it is pinned at the foot in the buttons\' place', async ({ page }) => {
  await page.goto('/?phone');
  await page.locator('#capture-text').fill('Made-up phone bar page');
  await page.locator('#capture .jot-page').click();
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click();
  await page.locator('#view-wall .card', { hasText: 'Made-up phone bar page' }).locator('.card-open').click();
  const sheet = page.locator('.sheet.show');
  await expect(sheet.locator('.log-add')).toBeHidden();
  await expect(sheet.locator(':scope > .acts')).toBeVisible();
  await sheet.locator('[data-page-tab="log"]').click();
  const bar = sheet.locator(':scope > .log-add');
  await expect(bar).toBeVisible();
  await expect(sheet.locator(':scope > .acts')).toBeHidden();
  for (const words of ['Made-up one', 'Made-up two', 'Made-up three']) {
    await bar.locator('#log-words').fill(words);
    await bar.locator('#log-words').press('Enter');
  }
  await expect(sheet.locator('[data-page-tab="log"]')).toHaveText('Log · 3'); // the tab carries the count
  const box = await bar.boundingBox();
  const sheetBox = await sheet.boundingBox();
  expect(box.height).toBeLessThanOrEqual(56); // one line
  expect(box.y + box.height).toBeGreaterThan(sheetBox.y + sheetBox.height - 60); // at the foot
  await sheet.locator('[data-page-tab="words"]').click();
  await expect(bar).toBeHidden();
});
