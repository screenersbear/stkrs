// The composer (handoff 15, Starky, 2026-12-13: "I dont like giving the title last"; the Mac too, his pick). The bar opens into one
// green box, title first; Checklist, Page and Save above it; the X keeps a draft. The checks the handoff lists.
import { test, expect } from '@playwright/test';
import { started, skipStages } from './_helpers.mjs';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const card = (page, words) => page.locator('#view-wall .card', { hasText: words });
const opener = (page, words) => card(page, words).locator('.card-open');

test('a one-word note in two steps: type, Save. It is a plain line, first on the wall', async ({ page }) => {
  await page.goto('/?phone');
  await started(page);
  await page.locator('#capture').click();
  await page.keyboard.type('gaffer');
  await page.locator('#capture .jot-save').click();
  await expect(page.locator('.ask')).toHaveCount(0);
  await expect(opener(page, 'gaffer')).toHaveAttribute('aria-label', /^gaffer\. a line,/);
  await expect(page.locator('#view-wall .card').first()).toContainText('gaffer');
});

test('Return moves from the title to the body; Save keeps the body with that title', async ({ page }) => {
  await page.goto('/?phone');
  await started(page);
  await page.locator('#jot-title').click();
  await expect(page.locator('#capture-text')).toHaveAttribute('placeholder', 'Return to write more. Or just Save.');
  await page.keyboard.type('drum fill reel');
  await page.keyboard.press('Enter');
  await expect(page.locator('#capture-text')).toBeFocused();
  await expect(page.locator('#jot-title')).toHaveValue('drum fill reel'); // Return made no new line in the title
  await page.keyboard.type('one song section, nine shots');
  await page.locator('#capture .jot-save').click();
  await expect(card(page, 'drum fill reel').locator('.card-title')).toHaveText('drum fill reel');
  await expect(card(page, 'drum fill reel')).toContainText('one song section, nine shots');
});

test('Checklist and Page switch on and off mid-note; only one is on; each keeps its kind', async ({ page }) => {
  await page.goto('/?phone');
  const list = page.locator('#capture .jot-list');
  const pageBtn = page.locator('#capture .jot-page');
  await page.locator('#jot-title').fill('B&H order');
  await page.locator('#capture-text').click();
  await list.click();
  await expect(page.locator('#capture-text')).toHaveValue('○ ');
  await page.keyboard.type('gaffer tape');
  await page.keyboard.press('Enter');
  await page.keyboard.type('sandbags');
  await pageBtn.click(); // Page on takes Checklist off, and its rings
  await expect(list).toHaveAttribute('aria-pressed', 'false');
  await expect(pageBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(pageBtn).toContainText('Page'); // in the box it still reads Page, in its white box
  await expect(page.locator('#capture-text')).toHaveValue('gaffer tape\nsandbags');
  await list.click(); // and back
  await expect(pageBtn).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#capture .jot-save').click();
  await expect(opener(page, 'B&H order')).toHaveAttribute('aria-label', /^B&H order\. a checklist,/);
  await expect(card(page, 'B&H order').locator('.card-items li')).toHaveCount(2);

  await page.locator('#jot-title').click();
  await page.keyboard.type('Shoot notes');
  await page.keyboard.press('Enter');
  await page.keyboard.type('A long start');
  await pageBtn.click();
  await page.locator('#capture .jot-save').click();
  await expect(opener(page, 'Shoot notes')).toHaveAttribute('aria-label', /^Shoot notes\. a page,/);
});

test('the X: empty keeps nothing; with words it keeps a draft for the next open, even after a reload', async ({ page }) => {
  await page.goto('/?phone');
  const before = await page.locator('#view-wall .card').count();
  await page.locator('#jot-title').click();
  await page.locator('#capture .jot-x').click();
  await expect(page.locator('#capture')).not.toHaveClass(/open/);
  await expect(page.locator('#view-wall .card')).toHaveCount(before);

  await page.locator('#jot-title').click();
  await page.keyboard.type('half a thought');
  await page.keyboard.press('Enter');
  await page.keyboard.type('more of it');
  await page.locator('#capture .jot-page').click();
  await page.locator('#capture .jot-x').click();
  await expect(page.locator('.ask')).toHaveCount(0); // it asks nothing
  await expect(page.locator('#view-wall .card')).toHaveCount(before);
  await page.reload();
  await page.locator('#capture').click();
  await expect(page.locator('#jot-title')).toHaveValue('half a thought');
  await expect(page.locator('#capture-text')).toHaveValue('more of it');
  await expect(page.locator('#capture .jot-page')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#capture .jot-save').click();
  await expect(opener(page, 'half a thought')).toHaveAttribute('aria-label', /a page,/);
  await page.reload();
  await expect(page.locator('#jot-title')).toHaveValue(''); // a kept note leaves no draft
});

test('a long body scrolls inside the box while the title and Save stay put', async ({ page }) => {
  await page.goto('/?phone');
  await started(page);
  await page.locator('#jot-title').click();
  await page.keyboard.type('A long one');
  await page.locator('#capture-text').fill(Array.from({ length: 80 }, (_, i) => `Made-up line ${i + 1}`).join('\n'));
  await page.locator('#capture-text').evaluate((el) => { el.scrollTop = el.scrollHeight; });
  const box = await page.locator('#capture-text').evaluate((el) => ({ scrolled: el.scrollTop, room: el.clientHeight, all: el.scrollHeight }));
  expect(box.scrolled).toBeGreaterThan(0);
  expect(box.all).toBeGreaterThan(box.room);
  const view = page.viewportSize();
  for (const still of ['#jot-title', '#capture .jot-save']) {
    const b = await page.locator(still).boundingBox();
    expect(b.y).toBeGreaterThanOrEqual(0);
    expect(b.y + b.height).toBeLessThan(view.height / 3);
  }
});

test('the box ends where the keyboard starts, so the keyboard never covers Save', async ({ page }) => {
  await page.goto('/?phone');
  await started(page);
  await page.locator('#jot-title').click();
  // A keyboard takes the bottom 300px: the visible part of the screen shrinks, and the box follows it.
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--vvh', `${innerHeight - 300}px`);
  });
  const bar = await page.locator('#capture').boundingBox();
  const view = page.viewportSize();
  expect(bar.y + bar.height).toBeLessThanOrEqual(view.height - 299);
  const save = await page.locator('#capture .jot-save').boundingBox();
  expect(save.y + save.height).toBeLessThan(view.height - 300);
  const clip = await page.locator('#capture .jot-attach').boundingBox();
  expect(clip.y + clip.height).toBeLessThanOrEqual(view.height - 300);
});

test('the paperclip sits at the foot of the box; picked files wait there as pills and are kept with the note', async ({ page }) => {
  const dir = mkdtempSync(join(tmpdir(), 'stkrs-compose-'));
  const sheet = join(dir, 'call-sheet.txt');
  writeFileSync(sheet, 'Made-up call sheet');
  await page.goto('/?phone');
  await started(page);
  await page.locator('#jot-title').click();
  const clip = await page.locator('#capture .jot-attach').boundingBox();
  const box = await page.locator('#capture').boundingBox();
  expect(clip.y).toBeGreaterThan(box.y + box.height - 80); // at the foot
  expect(clip.x).toBeGreaterThan(box.width / 2); // on the right
  await started(page);
  await page.locator('#jot-file').setInputFiles([sheet]);
  await expect(page.locator('#jot-picked .picked')).toContainText('call-sheet.txt');
  const pill = await page.locator('#jot-picked .picked').boundingBox();
  expect(pill.y).toBeGreaterThan(box.y + box.height - 80);
  await page.locator('#jot-title').fill('With a file');
  await page.locator('#capture .jot-save').click();
  await expect(card(page, 'With a file')).toContainText('call-sheet.txt');
  await expect(page.locator('#jot-picked .picked')).toHaveCount(0);
});

test('inside a project the bar reads "Add to this project", and a note saved there lands in it', async ({ page }) => {
  await page.goto('/?phone');
  await page.locator('#view-wall [data-new-project]').click();
  await page.keyboard.type('Made-up project');
  await page.keyboard.press('Enter');
  await skipStages(page);
  await expect(page.locator('#jot-title')).toHaveAttribute('placeholder', 'Add to this project');
  await page.locator('#capture').click();
  await page.keyboard.type('in the project');
  await page.locator('#capture .jot-save').click();
  await expect(card(page, 'in the project')).toBeVisible();
});

// The Mac (Starky, 2026-12-13: "maybe the mac doesn't fill the entire screen but it comes down"): the same box drops
// down from where the bar was, over the wall; the wall stays in view and nothing under the band moves.
test('on the Mac the box drops down from the bar, over the wall, and a click on the wall closes it', async ({ page }) => {
  test.skip(test.info().project.name !== 'desktop-chrome', 'the Mac window');
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto('/');
  await expect(page.locator('#view-wall .card').first()).toBeVisible();
  const rest = await page.locator('#capture').boundingBox();
  const wallBefore = await page.locator('#view-wall').boundingBox();
  await page.locator('#capture').click();
  await page.keyboard.type('Mac idea');
  const open = await page.locator('#capture').boundingBox();
  expect(Math.abs(open.y - rest.y)).toBeLessThanOrEqual(1); // it starts where the bar was
  expect(Math.abs(open.x - rest.x)).toBeLessThanOrEqual(1);
  expect(open.height).toBeGreaterThan(300);
  expect(open.y + open.height).toBeLessThan(860 - 40); // it comes down, never fills the window
  expect(await page.locator('#view-wall').boundingBox()).toEqual(wallBefore); // nothing under it moved
  await page.keyboard.press('Enter');
  await page.keyboard.type('more of it');
  await page.mouse.click(1250, 845); // the wall, under the box
  await expect(page.locator('#capture')).not.toHaveClass(/open/);
  await expect(page.locator('.sheet.show')).toHaveCount(0); // that click only closed the box: no card opened
  await expect(page.locator('#view-wall .card', { hasText: 'Mac idea' })).toHaveCount(0); // not kept: a draft
  await page.locator('#capture').click();
  await expect(page.locator('#jot-title')).toHaveValue('Mac idea');
  await page.locator('#capture-text').press('ControlOrMeta+Enter'); // Command-Return keeps it
  await expect(page.locator('.ask')).toHaveCount(0);
  await expect(page.locator('#view-wall .card', { hasText: 'Mac idea' }).locator('.card-title')).toHaveText('Mac idea');
});

// Starky, 2026-12-14: "trying to scroll on mobile pills from the top and breaks the window. the note should have a
// clear end at the bottom of the screen too".
const dragOn = (page, selector) => page.evaluate((sel) => {
  const el = document.querySelector(sel);
  const move = new Event('touchmove', { bubbles: true, cancelable: true }); // WebKit won't build a Touch by hand
  el.dispatchEvent(move);
  return move.defaultPrevented;
}, selector);

test('phone: a drag on the pills or the title moves nothing under the box; long words in the body still scroll', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a finger drag is the phone');
  await page.goto('/?phone');
  await started(page);
  await page.locator('#jot-title').click();
  await page.keyboard.type('the doubt');
  expect(await dragOn(page, '#capture .jot-list')).toBe(true);
  expect(await dragOn(page, '#jot-title')).toBe(true);
  expect(await dragOn(page, '#capture .jot-box')).toBe(true); // the green, with nothing to scroll
  await page.locator('#capture-text').fill(Array.from({ length: 80 }, (_, i) => `line ${i}`).join('\n'));
  expect(await dragOn(page, '#capture-text')).toBe(false);
  await page.locator('#capture .jot-x').click();
  expect(await dragOn(page, '#jot-title')).toBe(false); // closed: the wall scrolls as before
});

test('phone: the green box has a clear end above the bottom of the screen', async ({ page }) => {
  await page.goto('/?phone');
  await started(page);
  await page.locator('#jot-title').click();
  const box = await page.locator('#capture .jot-box').boundingBox();
  const screen = page.viewportSize();
  expect(screen.height - (box.y + box.height)).toBeGreaterThanOrEqual(12);
  const corner = await page.locator('#capture .jot-box').evaluate((el) => getComputedStyle(el).borderBottomLeftRadius);
  expect(parseFloat(corner)).toBeGreaterThan(0);
  const clip = await page.locator('#capture .jot-attach').boundingBox();
  expect(clip.y + clip.height).toBeLessThanOrEqual(box.y + box.height); // the paperclip stays inside the green
});
