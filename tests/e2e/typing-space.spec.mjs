// TYPING SPACE FIRST (handoff 28, Starky 2026-12-21: "can we prioritize typing space on the app?"). On the Mac a page's
// buttons sit on its top line; the Pages list and the Stages column beside a docked page each hide with their own ring
// and stay hidden per project; a narrow window hides Stages first. On the phone, with the keyboard up, a page keeps one
// slim line: back, its name and Done. Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot, started, skipStages } from './_helpers.mjs';

async function projectWithPage(page, name) {
  await page.locator('[data-new-project]').click();
  await page.keyboard.type(name);
  await page.keyboard.press('Enter');
  await skipStages(page);
  await jot(page, `Made-up typing page\n${'Made-up line of writing.\n'.repeat(20)}`, { asPage: true });
  await page.locator('.nb-tab[data-nb="notebook"]').click();
  await page.locator('.nb-page').first().click();
  return page.locator('.nb-sheet .sheet.docked');
}

test('Mac: a docked page has its buttons on its top line; Pages and Stages hide, stay hidden, and come back', async ({ page, baseURL }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the Mac notebook dock needs a wide window');
  const problems = watch(page, new URL(baseURL).origin);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await started(page);
  const sheet = await projectWithPage(page, 'Made-up typing project');
  const head = await sheet.locator('.sheet-head').boundingBox();
  const pin = sheet.locator('.acts [data-act="pin"]');
  const box = await pin.boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(head.y + head.height); // on the top line, not at the foot
  expect(box.width).toBeLessThanOrEqual(31);
  await expect(pin).toHaveAttribute('title', 'Pin');
  await expect(sheet.locator('.acts .act .sh').first()).not.toBeInViewport({ ratio: 1 }); // names for hover and screen readers
  await pin.click();
  await expect(page.locator('#toast')).toContainText('Pinned');
  await expect(page.locator('#plog .stage-col')).toBeVisible();
  await page.locator('.nb-side [data-side="pages"]').click();
  await expect(page.locator('.nb-side')).toBeHidden();
  await expect(page.locator('.side-show-pages')).toBeVisible();
  await page.locator('#plog [data-side="stages"]').click();
  await expect(page.locator('#plog')).toBeHidden();
  await expect(page.locator('.side-show-stages')).toBeVisible();
  const wide = await sheet.boundingBox();
  expect(wide.width).toBeGreaterThan(900); // the writing took their room
  await page.locator('#project-head .ring-btn').first().click(); // back to the main wall
  await page.locator('#view-wall .folder', { hasText: 'Made-up typing project' }).click();
  await expect(page.locator('.side-show-pages')).toBeVisible(); // remembered for this project
  await expect(page.locator('#plog')).toBeHidden();
  await page.locator('.side-show-pages').click();
  await expect(page.locator('.nb-side')).toBeVisible();
  await page.locator('.side-show-stages').click();
  await expect(page.locator('#plog .stage-col')).toBeVisible();
  expect(problems).toEqual([]);
});

test('Mac: in a narrower window the page still docks and Stages step aside first', async ({ page, baseURL }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the Mac notebook dock');
  const problems = watch(page, new URL(baseURL).origin);
  await page.setViewportSize({ width: 1200, height: 860 });
  await page.goto('/');
  await started(page);
  const sheet = await projectWithPage(page, 'Made-up narrow project');
  await expect(sheet).toBeVisible();
  await expect(page.locator('#plog')).toBeHidden();
  expect((await sheet.boundingBox()).width).toBeGreaterThanOrEqual(420);
  expect(problems).toEqual([]);
});

test('Mac: a page on the main wall has the same top line', async ({ page, baseURL }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the Mac look');
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await jot(page, 'Made-up wall page\nwith a line of writing', { asPage: true });
  await page.locator('#view-wall .card', { hasText: 'Made-up wall page' }).first().locator('.card-open').click();
  const sheet = page.locator('.sheet');
  const head = await sheet.locator('.sheet-head').boundingBox();
  const share = await sheet.locator('.acts [data-act="share"]').boundingBox();
  expect(share.y + share.height).toBeLessThanOrEqual(head.y + head.height);
  await sheet.locator('.acts [data-act="more"]').click();
  await expect(sheet.locator('.acts [data-act="move"]')).toBeVisible();
  expect(problems).toEqual([]);
});

test('Phone: with the keyboard up a page keeps one slim line, back, its name and Done', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.setViewportSize({ width: 390, height: 760 });
  await page.addInitScript(() => {
    const fake = new EventTarget();
    Object.defineProperties(fake, { height: { value: 400 }, offsetTop: { get: () => scrollY }, width: { value: 390 } });
    Object.defineProperty(window, 'visualViewport', { value: fake });
  });
  await page.goto('/?phone');
  await jot(page, 'Made-up phone page\nwith writing to type into', { asPage: true });
  await page.locator('#view-wall .card').first().locator('.card-open').click();
  const sheet = page.locator('.sheet');
  await expect(sheet).toHaveAttribute('data-keys', '');
  await expect(sheet.locator('.head-name')).toHaveText('Made-up phone page');
  await expect(sheet.locator('.head-done')).toBeVisible();
  await expect(sheet.locator('.trail')).toBeHidden();
  await expect(sheet.locator('.scrap-top')).toBeHidden();
  await expect(sheet.locator('> .acts')).toBeHidden();
  await sheet.locator('#words').click();
  await sheet.locator('.head-done').click();
  expect(await page.evaluate(() => document.activeElement?.id)).not.toBe('words');
  expect(problems).toEqual([]);
});

// Starky, 2026-12-22: "we shouldnt make space so much that you cant read things."
test('Mac: the Stages column reads: the kind and day under the words, and its ring clear of the bar', async ({ page, baseURL }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the Mac notebook dock needs a wide window');
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await started(page);
  for (const width of [1440, 1310]) {
    await page.setViewportSize({ width, height: 900 });
    if (width === 1440) await projectWithPage(page, 'Made-up documenting project');
    await expect(page.locator('#plog .sc-open').first()).toBeVisible();
    await expect(async () => { // measured in one go: a sync may draw the column again between two looks
      const at = await page.evaluate(() => {
        const box = (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width }; };
        return { row: box('#plog .sc-open'), words: box('#plog .sc-open > span'), meta: box('#plog .sc-open .sc-meta'), ring: box('#plog .side-ring'),
          heading: box('#plog h3.sh'), bar: box('#plog .log-add'), column: box('#plog'), sheet: box('.nb-sheet .sheet.docked') };
      });
      expect(at.meta.top).toBeGreaterThanOrEqual(at.words.bottom);
      expect(at.words.width).toBeGreaterThan(at.row.width - 30); // the whole line is the words'
      expect(at.ring.bottom).toBeLessThanOrEqual(at.bar.top);
      expect(at.ring.right).toBeLessThanOrEqual(at.heading.left);
      expect(at.column.right).toBeLessThanOrEqual(width);
      expect(at.column.width).toBeGreaterThanOrEqual(width === 1440 ? 285 : 226);
      expect(at.sheet.width).toBeGreaterThanOrEqual(419);
    }).toPass({ timeout: 5000 });
  }
  expect(problems).toEqual([]);
});
