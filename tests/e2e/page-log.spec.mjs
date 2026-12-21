// A PAGE'S LOG (handoff item 8B; the 03-page-log mockup): dated updates on a page, newest first, each with words,
// photos and files; Grow and a picked phase write their own lines; a ring plus on the card adds one from the wall.
// Made-up pages and files only.
import { test, expect } from '@playwright/test';
import { watch, jot, press, started, logReady, showLog, openMove } from './_helpers.mjs';

const sheet = { name: 'made-up shot list.txt', mimeType: 'text/plain', buffer: Buffer.from('Made-up shot list\n') };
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
    await started(page);
    const log = await openManifesto(page);
    await expect(log.locator(':scope > .sh')).toHaveText('Log · 0 updates');
    await logReady(page);
    await log.locator('.log-file-pick').setInputFiles([sheet]);
    await expect(log.locator('.log-picked')).toContainText('made-up shot list.txt');
    await log.locator('#log-words').fill('Made-up: tried the opening line on the team');
    await log.locator('#log-words').press('Enter');
    await expect(log.locator(':scope > .sh')).toHaveText('Log · 1 update');
    const entry = log.locator('.log-entry:not(.app)').first();
    await expect(entry.locator('.log-text')).toHaveValue('Made-up: tried the opening line on the team');
    await expect(entry.locator('.log-when')).toHaveText(/^\d{1,2} [A-Z][a-z]{2} · \d{1,2}:\d{2}$/);
    await expect(entry.locator('.log-file')).toContainText('shot-list.txt');
    await expect(log.locator('#log-words')).toHaveValue('');
    await entry.locator('.log-text').fill('Made-up: the team liked it');
    await entry.locator('.log-text').blur();
    await page.locator('.sheet [data-act="close"]').click();
    const card = page.locator('#view-wall .card', { hasText: 'Manifesto lines' });
    await expect(card.locator('.card-foot > span').first()).toHaveText('Page · now a newsletter'); // its phase kept here (handoff 20)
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
    await expect(page.locator('.sheet .page-log > .sh')).toHaveText('Log · 0 updates');
    expect(problems).toEqual([]);
  });
}

test('Shift-Return makes a new line in an update; Return keeps it', async ({ page }) => {
  await page.goto('/');
  await started(page);
  const log = await openManifesto(page);
  await logReady(page);
  await log.locator('#log-words').fill('Made-up first line');
  await log.locator('#log-words').press('Shift+Enter');
  await log.locator('#log-words').pressSequentially('second line');
  await log.locator('#log-words').press('Enter');
  await expect(log.locator('.log-entry:not(.app) .log-text')).toHaveValue('Made-up first line\nsecond line');
});

test('the ring plus on a page card adds an update from the wall', async ({ page }) => {
  await page.goto('/');
  await started(page);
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
  await expect(card.locator('.card-foot > span').first()).toHaveText('Page · now a newsletter'); // its phase kept here (handoff 20)
  await openManifesto(page);
  await expect(page.locator('.sheet .log-entry:not(.app) .log-text').first()).toHaveValue('Made-up: quick word from the wall');
});

// Starky, 2026-12-21: on the wall the line cut its own words off, and it vanished while he waited or typed (the wall
// is drawn again on every sync). Its words wrap in full, and the line, his words and the keyboard stay through a redraw.
test('the card update line shows all its words and stays through a redraw', async ({ page }) => {
  await page.goto('/');
  await started(page);
  const card = page.locator('#view-wall .card', { hasText: 'Manifesto lines' });
  await card.locator('.card-log-add').click();
  const words = card.locator('.card-log-words');
  const cut = () => words.evaluate((el) => el.scrollHeight > el.clientHeight + 1);
  expect(await cut()).toBe(false); // the hint reads in full
  await words.pressSequentially('Made-up: shot the first look today, the light was great and the talent nailed it');
  expect(await cut()).toBe(false); // and so does what he types
  const size = page.viewportSize();
  await page.setViewportSize({ width: size.width + 60, height: size.height }); // the wall is drawn again
  await expect(card.locator('.card-log-words')).toHaveValue(/talent nailed it$/);
  await expect(card.locator('.card-log-words')).toBeFocused();
  await page.keyboard.type(' twice');
  await card.locator('.card-log-words').press('Enter');
  await openManifesto(page);
  await expect(page.locator('.sheet .log-entry:not(.app) .log-text').first()).toHaveValue(/nailed it twice$/);
});

test('Page starts the log with what the note was; a picked phase writes a line', async ({ page }) => {
  await page.goto('/');
  await started(page);
  await jot(page, 'Made-up mood board idea');
  await expect(page.locator('.ask')).toHaveCount(0); // the title popup has gone before the next press
  await page.locator('#view-wall .card', { hasText: 'Made-up mood board idea' }).locator('.card-open').click();
  await press(page, 'grow');
  await expect(page.locator('.ask')).toContainText('Turn this note into a page?');
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('.sheet .page-cols')).toBeAttached();
  await showLog(page);
  const app = page.locator('.sheet .log-entry.app');
  await expect(app).toHaveCount(1);
  await expect(app.locator('.log-text')).toHaveValue('Started as a line: Made-up mood board idea');
  await expect(page.locator('.sheet .page-log > .sh')).toHaveText('Log · 0 updates');
  await page.locator('.sheet [data-act="phase"]').click(); // Next phase is folded to one line until pressed
  await page.locator('.sheet [data-became="newsletter"]').click();
  await page.locator('.sheet [data-phase-keep]').click(); // a phase asks first; Keep it here (handoff 20)
  // The log now reads in parts: the Newsletter part with its bar, ready for his words (Starky, 2026-12-13).
  const now = page.locator('.sheet .phase-part.now');
  await expect(now.locator('.sh')).toHaveText('Phase 2 · now');
  await expect(now.locator('.pp-name')).toHaveText('Newsletter');
  await expect(page.locator('#log-words')).toBeFocused();
  await page.keyboard.type('Made-up: shoot it Saturday');
  await page.keyboard.press('Enter'); // Return keeps it
  await expect(now.locator('.log-text')).toHaveValue('Made-up: shoot it Saturday');
  await page.reload();
  await page.locator('#view-wall .card', { hasText: 'Made-up mood board idea' }).locator('.card-open').click(); // one card: the note is the page now
  await expect(page.locator('.sheet .page-cols')).toBeAttached();
  await showLog(page);
  await expect(page.locator('.sheet .phase-part.now .log-text')).toHaveValue('Made-up: shoot it Saturday');
  await expect(page.locator('.sheet .phase-part:not(.now) .log-text')).toHaveValue(/^Started as a line: /);
  // The x asks in the popup before the update goes.
  await page.locator('.sheet .phase-part.now [data-log="drop"]').click();
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('.sheet .phase-part.now .thread-none')).toHaveText('Nothing in this part yet.');
});

test('a note\'s Next phase heading reads bigger than the small labels; a page shows its phase path instead', async ({ page }) => {
  await page.goto('/');
  await started(page);
  await openManifesto(page);
  await expect(page.locator('.sheet .phase-line')).toHaveCount(0); // a page: the path line (handoff 14)
  await expect(page.locator('.sheet .trail .tstop.this .tname')).toHaveText('Idea'); // its newsletter mark counts as kept here (20)
  await expect(page.locator('.sheet .trail .tstop.now')).toContainText('Newsletter');
  await page.locator('.sheet [data-act="close"]').click();
  await jot(page, 'Made-up heading note');
  await page.locator('#view-wall .card', { hasText: 'Made-up heading note' }).locator('.card-open').click();
  const big = await page.locator('.sheet .phase-line .sh').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const small = await page.locator('.sheet .acts .sh').first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(big).toBeGreaterThanOrEqual(small + 4);
});

test('on the Mac the log sits beside the writing (under it in a narrow window), with no tabs', async ({ page }, info) => {
  await page.goto('/');
  await started(page);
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
  await started(page);
  await jot(page, 'Made-up phone page', { asPage: true });
  await page.locator('#view-wall .card', { hasText: 'Made-up phone page' }).locator('.card-open').click();
  await expect(page.locator('.sheet .page-tabs')).toHaveCount(0); // handoff 22: just writing until it has a log
  await showLog(page); // Update starts one, on the Log tab
  await logReady(page);
  await page.locator('#log-words').fill('Made-up: first update');
  await page.locator('#log-words').press('Enter');
  await page.locator('.sheet [data-page-tab="words"]').click();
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
  await started(page);
  await page.locator('#view-wall .card', { hasText: 'Manifesto lines' }).locator('.card-open').click();
  await openMove(page);
  await expect(page.locator('.sheet .move-panel')).toBeVisible();
  await expect(page.locator('.sheet .page-cols')).toBeHidden(); // Starky, 2026-12-12: "a weird progress bar on the right"
  await page.locator('.sheet .sheet-head [data-act="move"]').click(); // the shelf name at the top closes it again
  await expect(page.locator('.sheet .move-panel')).toHaveCount(0);
  await expect(page.locator('.sheet .page-log')).toBeVisible();
});

// Handoff item 11 (the 13-page-update-bar mockup, Starky, 2026-12-12: "yes the mockup is perfect for both").
test('Mac: a page\'s update bar is one line at the top of its log column, never under the writing', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the Mac popup');
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto('/');
  await started(page);
  await page.locator('[data-new-project]').click();
  await page.keyboard.type('Made-up bar project');
  await page.keyboard.press('Enter');
  await jot(page, 'Made-up: a page in a project', { asPage: true });
  await page.locator('#view-wall .card', { hasText: 'a page in a project' }).locator('.card-open').click();
  await expect(page.locator('.sheet .page-log')).toHaveCount(0); // handoff 22: just writing until it has a log
  await showLog(page); // the Update ring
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
  await logReady(page);
  await bar.locator('#log-words').fill(long);
  await bar.locator('#log-words').press('Enter');
  await expect(page.locator('.sheet .log-entry:not(.app) .log-text').first()).toHaveValue(long);
});

test('phone: no bar on the Writing tab; on the Log tab it is pinned at the foot in the buttons\' place', async ({ page }) => {
  await page.goto('/?phone');
  await started(page);
  await jot(page, 'Made-up phone bar page', { asPage: true });
  await page.locator('#view-wall .card', { hasText: 'Made-up phone bar page' }).locator('.card-open').click();
  const sheet = page.locator('.sheet.show');
  await expect(sheet.locator('.log-add')).toBeHidden();
  await expect(sheet.locator(':scope > .acts')).toBeVisible();
  await showLog(page); // handoff 22: the Update ring starts its log, on the Log tab
  const bar = sheet.locator(':scope > .log-add');
  await expect(bar).toBeVisible();
  await expect(sheet.locator(':scope > .acts')).toBeHidden();
  for (const words of ['Made-up one', 'Made-up two', 'Made-up three']) {
    await logReady(page);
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
