// KEEP IT HERE (handoff 20, mockup 14-phase-keep-here): a Next phase asks on every kind of note; Keep it here turns a
// small note into a page in place (one card, no route), its path reads Idea then the phase "now", its log reads in
// parts; taking a phase off folds its part back; its own page still works, and the stage offer follows only that.
// The short message never covers a button. Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot, jotTitled, logReady, showLog, skipStages } from './_helpers.mjs';

const card = (page, words) => page.locator('#view-wall .card', { hasText: words });
const openCard = (page, words) => card(page, words).first().locator('.card-open').click();
async function pick(page, what) {
  await page.locator('.sheet [data-act="phase"]').first().click();
  await page.locator(`.sheet [data-became="${what}"]`).click();
  await expect(page.locator('.sheet .phase-ask')).toBeVisible();
}
const close = async (page) => { await page.locator('.sheet [data-act="close"]').click(); await expect(page.locator('.sheet')).toBeHidden(); };

for (const where of ['/', '/?phone']) {
  const mac = where === '/';
  test(`${mac ? 'Mac' : 'Phone'}: a line, points and a checklist are each kept here as one page, one card`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    for (const [words, opts, started] of [['Made-up the doubt', {}, 'line'], ['Made-up first\nMade-up second', { points: true }, 'points'], ['Made-up tape', { list: true }, 'checklist']]) {
      if (opts.points) await jot(page, words); else await jot(page, words, { list: !!opts.list });
      const name = words.split('\n')[0];
      await expect(card(page, name).first()).toBeVisible();
      const before = await page.locator('#view-wall .card').count();
      await openCard(page, name);
      await pick(page, 'newsletter');
      await expect(page.locator('.sheet .phase-ask-words')).toHaveText('Keep it in this note? It stays one piece, and its log starts a Newsletter part from today. Its own page is a new one, joined to this.');
      await expect(page.locator('.sheet [data-phase-keep]')).toHaveText('Keep it here');
      await expect(page.locator('.sheet [data-phase-new]')).toHaveText('Give the newsletter its own page');
      await page.locator('.sheet [data-phase-keep]').click();
      await expect(page.locator('.sheet .page-cols')).toBeAttached(); // a page now, in place
      await expect(page.locator('.sheet .trail .tstop.this .tname')).toHaveText('Idea');
      await expect(page.locator('.sheet .trail .tstop.now')).toContainText('Newsletter');
      await showLog(page);
      await expect(page.locator('.sheet .phase-part.now .pp-name')).toHaveText('Newsletter');
      await expect(page.locator('.sheet .phase-part:not(.now) .log-text').first()).toHaveValue(/^Started as /);
      if (started === 'checklist') await expect(page.locator('.sheet .page-words')).toContainText('Made-up tape');
      await close(page);
      await expect(page.locator('#view-wall .card')).toHaveCount(before); // never a second card
      await expect(card(page, name).first()).toContainText('Page · now a newsletter');
    }
    expect(problems).toEqual([]);
  });
}

test('Phone: a kept phase, a second one cancelled on the page, then the first taken off with its update; the picker stays grey', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/?phone');
  await jot(page, 'Made-up idea for a zine');
  await openCard(page, 'Made-up idea for a zine');
  await pick(page, 'newsletter');
  await page.locator('.sheet [data-phase-keep]').click();
  await logReady(page);
  await page.locator('#log-words').fill('Made-up: newsletter draft');
  await page.locator('#log-words').press('Enter');
  // Now a page: a second phase offers both ways too (Starky, 2026-12-24); Cancel marks nothing.
  await pick(page, 'video');
  await expect(page.locator('.sheet [data-phase-keep]')).toHaveText('Keep it here');
  await expect(page.locator('.sheet [data-phase-new]')).toHaveText('Give the video its own page');
  await page.locator('.sheet [data-phase-cancel]').click();
  await expect(page.locator('.sheet .phase-ask')).toHaveCount(0);
  await showLog(page);
  await expect(page.locator('.sheet .phase-part .pp-name')).toHaveText(['Newsletter', 'Idea']);
  await expect(page.locator('.sheet .trail .tname')).toHaveText(['Idea', 'Newsletter', 'Next phase']);
  await page.locator('.sheet [data-act="phase"]').first().click();
  await expect(page.locator('.sheet [data-became="page"]')).toHaveCount(0); // a page is never offered A full page
  const video = page.locator('.sheet [data-became="video"]');
  await page.mouse.move(1, 1);
  const look = await video.evaluate((b) => { const c = getComputedStyle(b); return [b.getAttribute('aria-pressed'), c.fontWeight, c.color]; });
  expect(look).toEqual(['false', '500', 'rgb(85, 97, 106)']); // regular weight and grey again (20D)
  // Newsletter taken off with an update in its part: the update folds into Idea, kept.
  await page.locator('.sheet [data-became="newsletter"]').click();
  await expect(page.locator('.sheet .phase-log')).toHaveCount(0); // nothing kept here: the log is whole again
  await expect(page.locator('.sheet .log-text').first()).toHaveValue('Made-up: newsletter draft');
  await expect(page.locator('.sheet .page-cols')).toBeAttached(); // still a page
  expect(problems).toEqual([]);
});

test('Mac: its own page from a note on the main wall: two cards and no stage offer; in a project the offer shows only there', async ({ page, baseURL }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the Mac look');
  const problems = watch(page, new URL(baseURL).origin);
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto('/');
  await jot(page, 'Made-up loose idea');
  await openCard(page, 'Made-up loose idea');
  await pick(page, 'shoot');
  await page.locator('.sheet [data-phase-new]').click();
  await expect(page.locator('.sheet #title-words')).toHaveValue('Made-up loose idea [shoot]');
  await expect(page.locator('.sheet .stage-offer')).toHaveCount(0);
  await close(page);
  await expect(card(page, 'Made-up loose idea')).toHaveCount(2);

  await page.locator('[data-new-project]').click();
  await page.keyboard.type('Made-up keep project');
  await page.keyboard.press('Enter');
  await skipStages(page);
  await jotTitled(page, 'Made-up box page', 'Made-up words'); // a sticker: Keep it here makes it a page
  await openCard(page, 'Made-up box page');
  await pick(page, 'video');
  await page.locator('.sheet [data-phase-keep]').click();
  await expect(page.locator('.sheet .stage-offer')).toHaveCount(0); // kept here with no stage of that name: nothing to offer
  await pick(page, 'shoot');
  await page.locator('.sheet [data-phase-new]').click();
  await expect(page.locator('.sheet .stage-offer')).toBeVisible(); // its own page: the offer, as before
  expect(problems).toEqual([]);
});

test('Phone: a phase kept here stays on the path after closing', async ({ page }) => {
  await page.goto('/?phone');
  await page.evaluate(() => localStorage.setItem('stkrs-how-seen', '1'));
  await jotTitled(page, 'Made-up old page', 'Made-up words');
  await openCard(page, 'Made-up old page');
  await pick(page, 'post');
  await page.locator('.sheet [data-phase-keep]').click();
  await close(page);
  await openCard(page, 'Made-up old page');
  await expect(page.locator('.sheet .trail .tstop.now')).toContainText('Post');
});

test('Phone (small): the message sits above the action rings, never on them', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?phone');
  await jot(page, 'Made-up small phone note');
  await openCard(page, 'Made-up small phone note');
  await pick(page, 'newsletter');
  await page.locator('.sheet [data-phase-keep]').click();
  await page.locator('.sheet [data-page-tab="words"]').click(); // the action rings show under the writing
  await page.locator('.sheet [data-act="phase"]').first().click();
  await page.locator('.sheet [data-became="newsletter"]').click(); // "Took off a newsletter."
  const toast = page.locator('#toast');
  await expect(toast).toHaveText('Took off a newsletter.Undo'); // with its Undo (12-21)
  await page.waitForTimeout(250); // its fade in
  const box = await toast.boundingBox();
  const rings = await page.locator('.sheet .acts').boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(rings.y + 1);
  expect(await toast.evaluate((t) => getComputedStyle(t).borderTopLeftRadius)).toBe('8px');
});
