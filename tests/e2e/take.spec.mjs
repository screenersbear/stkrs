// HIGHLIGHT, PLUS, A NEW NOTE OR PAGE (handoff 24). Words highlighted in an open note or page show a small plus; it asks
// "Take this to a new" Note or Page, keeps the new one where the old one lives, and offers Open and Undo. The old one
// keeps its words. Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot, started, skipStages } from './_helpers.mjs';

const card = (page, words) => page.locator('#view-wall .card', { hasText: words });

// The open note's words, as they are kept (written as they look since 2026-12-27: ui/components/page-words.js).
const valueOf = (page) => page.locator('.sheet #words').evaluate((el) => el.value);
// Highlight from `from` to the end of the note's words box.
async function highlight(page, from) {
  await page.locator('.sheet #words').evaluate((box, at) => {
    box.focus();
    const text = [...box.querySelectorAll('.ln')].map((n) => n.firstChild).find((n) => n.data?.includes(at));
    getSelection().setBaseAndExtent(text, text.data.indexOf(at), text, text.data.length);
  }, from);
}

for (const where of ['/', '/?phone']) {
  const look = where === '/' ? 'Mac' : 'Phone';
  test(`${look}: highlighted words go to a new note with the plus; Open shows it, the old note keeps its words`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await started(page);
    await jot(page, 'Made-up take');
    await card(page, 'Made-up take').first().locator('.card-open').click();
    await page.locator('.sheet #words').fill('Made-up take\nan idea worth its own note');
    const plus = page.locator('.take-plus');
    await expect(plus).toBeHidden();
    await highlight(page, 'an idea');
    await expect(plus).toBeVisible();
    await plus.click();
    const ask = page.locator('.ask');
    await expect(ask.locator('.ask-title')).toHaveText('Take this to a new');
    await ask.locator('[data-ask-pick="note"]').click();
    await expect(page.locator('#toast')).toContainText('Made a note');
    await expect(plus).toBeHidden();
    await expect.poll(() => valueOf(page)).toBe('Made-up take\nan idea worth its own note');
    await page.locator('#toast button', { hasText: 'Open' }).click();
    await expect.poll(() => valueOf(page)).toBe('an idea worth its own note');
    await page.locator('.sheet [data-act="close"]').first().click();
    await expect(card(page, 'an idea worth its own note')).toHaveCount(2); // the old note and the new one
    expect(problems).toEqual([]);
  });

  test(`${look}: Cancel makes nothing; Page makes a page, and Undo takes it back`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await started(page);
    await jot(page, 'Made-up second take');
    await card(page, 'Made-up second take').first().locator('.card-open').click();
    await page.locator('.sheet #words').fill('Made-up second take\nlong writing starts here');
    const cards = await page.locator('#view-wall .card').count();
    await highlight(page, 'long writing');
    await page.locator('.take-plus').click();
    await page.locator('.ask [data-ask="no"]', { hasText: 'Cancel' }).click();
    await expect(page.locator('.ask')).toHaveCount(0);
    await expect(page.locator('#view-wall .card')).toHaveCount(cards);
    await expect(page.locator('.take-plus')).toBeVisible(); // the words are still highlighted, so the plus is back
    await page.locator('.take-plus').click();
    await page.locator('.ask [data-ask-pick="page"]').click();
    await expect(page.locator('#toast')).toContainText('Made a page');
    await expect(page.locator('#view-wall .card')).toHaveCount(cards + 1);
    await page.locator('#toast button', { hasText: 'Undo' }).click();
    await expect(page.locator('#view-wall .card')).toHaveCount(cards);
    expect(problems).toEqual([]);
  });
}

test('Mac: words highlighted on a page take the plus too, and inside a project the new note stays in it', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await started(page);
  await page.locator('#view-wall [data-new-project]').click();
  await page.locator('.ask #ask-text').fill('Made-up take project');
  await page.locator('.ask [data-ask="yes"]').click();
  await skipStages(page);
  await expect(page.locator('#project-head')).toContainText('Made-up take project');
  await jot(page, 'Made-up page to take from\nthe part to lift out', { asPage: true });
  await card(page, 'Made-up page to take from').first().locator('.card-open').click();
  await page.locator('.sheet page-words').evaluate((box) => {
    const text = [...box.querySelectorAll('*')].map((n) => n.firstChild).find((n) => n?.nodeType === 3 && n.data.includes('the part'));
    const range = document.createRange();
    range.setStart(text, 0);
    range.setEnd(text, text.data.length);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
  });
  await page.locator('.take-plus').click();
  await page.locator('.ask [data-ask-pick="note"]').click();
  await expect(page.locator('#toast')).toContainText('Made a note');
  await page.locator('.sheet [data-act="close"]').first().click();
  await expect(page.locator('#project-head')).toContainText('Made-up take project'); // still inside the project
  await expect(page.locator('#view-wall .card', { hasText: /^((?!Made-up page).)*the part to lift out/ })).toHaveCount(1);
  expect(problems).toEqual([]);
});
