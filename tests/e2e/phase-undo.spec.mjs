// UNDO A PHASE (Starky, 2026-12-21: "i accidentally made a page into a video but that's not the case. there needs to be
// a way to undo that"). Keep it here and its own page each end with Undo; later, pressing the phase on the path asks
// "Not a video after all?" and takes it off. Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot, jotTitled } from './_helpers.mjs';

const card = (page, words) => page.locator('#view-wall .card', { hasText: words });
const openCard = (page, words) => card(page, words).first().locator('.card-open').click();
async function pick(page, what) {
  await page.locator('.sheet [data-act="phase"]').first().click();
  await page.locator(`.sheet [data-became="${what}"]`).click();
  await expect(page.locator('.sheet .phase-ask')).toBeVisible();
}
const close = async (page) => { await page.locator('.sheet [data-act="close"]').click(); await expect(page.locator('.sheet')).toBeHidden(); };
const undo = (page) => page.locator('#toast .toast-act', { hasText: 'Undo' });

for (const where of ['/', '/?phone']) {
  const mac = where === '/';
  test(`${mac ? 'Mac' : 'Phone'}: a note kept as a video by mistake: press Video on its path, take it off, and Undo that`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await jotTitled(page, 'Made-up wrong turn', 'Made-up words'); // a sticker kept as a video (a page can no longer keep one)
    await openCard(page, 'Made-up wrong turn');
    await pick(page, 'video');
    await page.locator('.sheet [data-phase-keep]').click();
    const video = page.locator('.sheet .trail .tstop.now [data-phase-off="video"]');
    await expect(video).toContainText('Video');
    await video.click();
    await expect(page.locator('.sheet .phase-off .phase-ask-title')).toHaveText('Not a video after all?');
    await page.locator('.sheet [data-phase-off-no]').click(); // Keep it: nothing changes
    await expect(page.locator('.sheet .phase-off')).toHaveCount(0);
    await expect(video).toBeVisible();
    await video.click();
    await page.locator('.sheet [data-phase-off-yes]').click();
    await expect(page.locator('.sheet .trail .tstop.now')).toHaveCount(0);
    await expect(page.locator('.sheet .trail .tname')).toHaveText(['Made-up wrong turn', 'Next phase']);
    await expect(page.locator('#toast')).toContainText('Took off a video.');
    await undo(page).click(); // changed his mind again: back to a video
    await expect(page.locator('.sheet .trail .tstop.now')).toContainText('Video');
    await expect(page.locator('#toast')).toContainText('Back to a video.');
    await page.locator('.sheet [data-phase-off="video"]').click();
    await page.locator('.sheet [data-phase-off-yes]').click();
    await close(page);
    await expect(card(page, 'Made-up wrong turn').first()).not.toContainText('now a video');
    expect(problems).toEqual([]);
  });
}

test('Phone: Undo right after Keep it here puts a line back as the line it was', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/?phone');
  await jot(page, 'Made-up slip of the thumb');
  await openCard(page, 'Made-up slip of the thumb');
  await pick(page, 'video');
  await page.locator('.sheet [data-phase-keep]').click();
  await expect(page.locator('.sheet .page-cols')).toBeAttached();
  await undo(page).click();
  await expect(page.locator('#toast')).toContainText('Not a video after all.');
  await expect(page.locator('.sheet .page-cols')).toHaveCount(0); // a note again, not a page
  await expect(page.locator('.sheet .trail')).toHaveCount(0);
  await close(page);
  await expect(card(page, 'Made-up slip of the thumb').first()).not.toContainText('Page');
  expect(problems).toEqual([]);
});

test('Phone: Undo after writing in the new part takes the phase off but keeps the words and the page', async ({ page }) => {
  await page.goto('/?phone');
  await jotTitled(page, 'Made-up kept writing', 'Made-up words');
  await openCard(page, 'Made-up kept writing');
  await pick(page, 'video');
  await page.locator('.sheet [data-phase-keep]').click();
  await page.locator('#log-words').fill('Made-up: a thought');
  await page.locator('#log-words').press('Enter');
  await expect(page.locator('.sheet .log-text').first()).toHaveValue('Made-up: a thought');
  // The first line's Undo is gone by now; the path still takes it off, and the update stays.
  await page.locator('.sheet [data-phase-off="video"]').click();
  await page.locator('.sheet [data-phase-off-yes]').click();
  await expect(page.locator('.sheet .trail .tstop.now')).toHaveCount(0);
  await expect(page.locator('.sheet .log-text').first()).toHaveValue('Made-up: a thought');
});

test('Mac: Undo after "Give the video its own page": the new page goes and the first loses the phase', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await jotTitled(page, 'Made-up own page slip', 'Made-up words', { asPage: true });
  await expect(page.locator('#view-wall .card', { hasText: 'Made-up own page slip' })).toHaveCount(1); // counted only once it is on the wall
  const before = await page.locator('#view-wall .card').count();
  await openCard(page, 'Made-up own page slip');
  await pick(page, 'video');
  await page.locator('.sheet [data-phase-new]').click();
  await expect(page.locator('.sheet #title-words')).toHaveValue('Made-up own page slip [video]');
  await undo(page).click();
  await expect(page.locator('#toast')).toContainText('No video page after all.');
  await expect(page.locator('.sheet #title-words')).toHaveValue('Made-up own page slip'); // the first page, open again
  await expect(page.locator('.sheet .trail .tname')).toHaveText(['Made-up own page slip', 'Next phase']);
  await close(page);
  await expect(page.locator('#view-wall .card')).toHaveCount(before);
  expect(problems).toEqual([]);
});
