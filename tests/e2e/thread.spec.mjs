// A THREAD OF PAGES (handoff item 12) and the stage offer (12B): a Next phase on a page can make the phase a page of
// its own, joined to the first; in a project, the new page offers to start a stage of that name. Made-up pages only.
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

async function newProject(page, name) {
  await page.locator('[data-new-project]').click();
  await page.keyboard.type(name);
  await page.keyboard.press('Enter');
  await expect(page.locator('#project-head .project-name')).toContainText(name);
}
async function newPage(page, title, words) {
  await page.locator('#capture-text').fill(words);
  await page.locator('#capture .jot-page').click();
  await page.locator('#capture .capture-go').click();
  await page.locator('#ask-text').fill(title);
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('.ask')).toHaveCount(0);
}
const openCard = (page, title) => page.locator('#view-wall .card', { has: page.locator('.card-title', { hasText: new RegExp(`^${title.replace(/[[\]]/g, '\\$&')}$`) }) }).locator('.card-open').click();
async function pickPhase(page, what) {
  await page.locator('.sheet [data-act="phase"]').click();
  await page.locator(`.sheet [data-became="${what}"]`).click();
  await expect(page.locator('.sheet .phase-ask')).toBeVisible();
}
const showLog = async (page) => {
  const tab = page.locator('.sheet [data-page-tab="log"]');
  if (await tab.isVisible()) await tab.click();
};
const close = async (page) => {
  await page.locator('.sheet [data-act="close"]').click();
  await expect(page.locator('.sheet')).toBeHidden();
};

for (const where of ['/', '/?phone']) {
  test(`${where}: Just mark it marks the page as before; a new page from a main-wall page asks nothing more`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await newPage(page, 'Made-up wall idea', 'Made-up words for it');
    await openCard(page, 'Made-up wall idea');
    await pickPhase(page, 'post');
    await expect(page.locator('.sheet .phase-ask-title')).toHaveText('This idea is becoming a post.');
    await page.locator('.sheet [data-phase-mark]').click();
    await expect(page.locator('.sheet .phase-ask')).toHaveCount(0);
    await expect(page.locator('.sheet [data-became="post"]')).toHaveAttribute('aria-pressed', 'true');
    await showLog(page);
    await expect(page.locator('.sheet .log-entry.app .log-text').first()).toHaveValue(/^Next phase: /);
    await expect(page.locator('.sheet .thread-line')).toHaveCount(0); // no thread: only marked
    await page.locator('.sheet [data-became="video"]').click();
    await page.locator('#phase-words').fill('Made-up: a reel of it');
    await page.locator('.sheet [data-phase-new]').click();
    await expect(page.locator('.sheet #title-words')).toHaveValue('Made-up wall idea [video]');
    await expect(page.locator('.sheet .thread-line')).toContainText('Came from');
    await expect(page.locator('.sheet .stage-offer')).toHaveCount(0); // the main wall: no project, no offer
    await close(page);
    await expect(page.locator('#view-wall .card', { hasText: 'Made-up wall idea [video]' })).toContainText('from the idea');
    expect(problems).toEqual([]);
  });
}

test('a thread of three reads from each end; renaming keeps the links; archiving one leaves a plain line', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await newPage(page, 'Made-up seed', 'Made-up first thoughts');
  await openCard(page, 'Made-up seed');
  await pickPhase(page, 'shoot');
  await page.locator('.sheet [data-phase-new]').click();
  await expect(page.locator('.sheet .thread-link')).toHaveText('Made-up seed');
  await pickPhase(page, 'video');
  await page.locator('.sheet [data-phase-new]').click();
  await expect(page.locator('.sheet .thread-line')).toContainText('Came from');
  await showLog(page);
  const log = page.locator('.sheet .thread-log');
  await expect(log.locator('.thread-this .sh')).toHaveText('Video · this page');
  await expect(log.locator('.thread-fold .sh')).toHaveText(['Shoot', 'Idea']);
  await log.locator('.thread-fold', { hasText: 'Idea' }).click(); // the other end
  await expect(page.locator('.sheet .thread-line')).toContainText('Became');
  await showLog(page);
  await expect(page.locator('.sheet .thread-log .thread-fold .sh')).toHaveText(['Video', 'Shoot']);
  await close(page);
  // Rename the shoot page: the seed still links to it.
  await openCard(page, 'Made-up seed [shoot]');
  const title = page.locator('.sheet #title-words');
  await title.fill('Made-up studio day');
  await title.press('Enter');
  await close(page);
  await openCard(page, 'Made-up seed');
  await page.locator('.sheet .thread-link', { hasText: 'a shoot' }).click();
  await expect(page.locator('.sheet .thread-link').first()).toHaveText('Made-up seed');
  // Archive the shoot page: the seed keeps a plain line where the link was.
  await page.locator('.sheet [data-act="archive"]').click();
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('.sheet')).toBeHidden();
  await openCard(page, 'Made-up seed');
  await expect(page.locator('.sheet .thread-gone')).toHaveText('a shoot');
  expect(problems).toEqual([]);
});

test('in a project: the stage offer, Not now, Start, leaving the page, and no offer when the stage has that name', async ({ page, baseURL }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the Mac look shows the Stages column beside the wall');
  const problems = watch(page, new URL(baseURL).origin);
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto('/');
  await newProject(page, 'Made-up thread project');
  await newPage(page, 'Made-up box idea', 'Made-up noise box');
  await openCard(page, 'Made-up box idea');
  await pickPhase(page, 'shoot');
  await page.locator('.sheet [data-phase-new]').click();
  const offer = page.locator('.sheet .stage-offer');
  await expect(offer).toContainText('The project is still on Started.');
  await offer.locator('[data-offer="no"]').click(); // Not now: gone, nothing started
  await expect(offer).toHaveCount(0);
  await expect(page.locator('#plog .sc-stage .sc-name')).toHaveText(['Started']);
  await close(page);
  await openCard(page, 'Made-up box idea [shoot]');
  await expect(page.locator('.sheet .stage-offer')).toHaveCount(0); // leaving the page: the offer is gone for good
  await pickPhase(page, 'video');
  await page.locator('.sheet [data-phase-new]').click();
  await page.locator('.sheet .stage-offer [data-offer="yes"]').click();
  await expect(page.locator('#toast')).toContainText('Stage started: Video.');
  await expect(page.locator('.sheet .stage-offer')).toHaveCount(0);
  await close(page);
  const now = page.locator('#plog .sc-stage.now');
  await expect(now.locator('.sc-name')).toHaveText('Video');
  await expect(now.locator('.sc-open', { hasText: 'Made-up box idea [shoot] [video]' })).toBeVisible(); // the page sits in its stage
  // A video page again: the project is already on Video, so nothing is offered.
  await openCard(page, 'Made-up box idea');
  await pickPhase(page, 'video');
  await page.locator('.sheet [data-phase-new]').click();
  await expect(page.locator('.sheet .thread-line')).toContainText('Came from');
  await expect(page.locator('.sheet .stage-offer')).toHaveCount(0);
  expect(problems).toEqual([]);
});
