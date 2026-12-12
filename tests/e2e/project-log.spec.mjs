// A PROJECT'S LOG (Starky, 2026-12-12): the page's log, project wide. On the Mac down the right of the project's wall;
// on the phone under a Log tab at the top. New stage writes its own marked line. Made-up projects only.
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

async function newProject(page, name) {
  await page.locator('[data-new-project]').click();
  await page.keyboard.type(name);
  await page.keyboard.press('Enter');
  await expect(page.locator('#project-head .project-name')).toContainText(name);
}

test('Mac: the log beside the wall keeps updates and each new stage\'s line; the description stays apart', async ({ page, baseURL }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the Mac look; the phone has its own test below');
  const problems = watch(page, new URL(baseURL).origin);
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto('/');
  await newProject(page, 'Made-up log project');
  const log = page.locator('#plog .project-log');
  await expect(log).toBeVisible();
  await expect(log.locator('.sh')).toHaveText('Log · 0 updates');
  const wallBox = await page.locator('#view-wall').boundingBox();
  const logBox = await log.boundingBox();
  expect(logBox.x).toBeGreaterThan(wallBox.x + wallBox.width - 2); // down the right, beside the wall

  await log.locator('#plog-words').fill('Made-up: booked the studio');
  await log.locator('#plog-words').press('Enter');
  await expect(log.locator('.sh')).toHaveText('Log · 1 update');
  await expect(log.locator('#plog-words')).toHaveValue('');
  await expect(log.locator('.log-entry:not(.app) .log-text')).toHaveValue('Made-up: booked the studio');

  await page.locator('#project-head [data-stage-add]').first().click();
  await page.locator('#ask-text').fill('Shoot');
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(log.locator('.log-entry.app').first().locator('.log-text')).toHaveValue('Next stage: Shoot');
  await expect(log.locator('.sh')).toHaveText('Log · 2 updates');

  await page.locator('#project-head [data-proj="settings"]').click();
  await expect(page.locator('#set-words')).toHaveValue('');
  await page.locator('#set-words').fill('Made-up description');
  await page.locator('.project-set [data-set="save"]').click();
  await expect(page.locator('#toast')).toContainText('Project saved.'); // kept before the reload, never cut off mid-save
  await expect(log.locator('.log-entry')).toHaveCount(2); // the log kept
  await page.reload();
  await page.locator('#view-wall .folder', { hasText: 'Made-up log project' }).locator('.card-open').click();
  await expect(page.locator('#plog .log-entry')).toHaveCount(2);
  await page.locator('#plog .log-entry:not(.app) [data-log="drop"]').click();
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('#plog .log-entry')).toHaveCount(1);
  await page.locator('#project-head [data-proj="back"]').click();
  await expect(page.locator('#plog')).toBeHidden();
  await expect(page.locator('#view-wall .folder', { hasText: 'Made-up log project' })).toContainText('Made-up description');
  expect(problems).toEqual([]);
});

test('Mac: an open page holds its head still while the writing and the log scroll on their own', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the phone opens a note over the whole screen');
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto('/');
  await page.locator('#view-wall .card', { hasText: 'Manifesto lines' }).locator('.card-open').click();
  const sheet = page.locator('.sheet');
  await expect(sheet.locator('.page-log')).toBeVisible();
  // A long update shows whole, with no words hidden inside its box (Starky, 2026-12-12).
  const long = 'Made-up: '.concat('a long update that wraps over many lines in the narrow log column. '.repeat(8));
  await sheet.locator('#log-words').fill(long);
  await sheet.locator('#log-words').press('Enter');
  const kept = sheet.locator('.log-entry:not(.app) .log-text').first();
  await expect(kept).toHaveValue(long.trim());
  const look = await sheet.evaluate((el) => ({
    body: getComputedStyle(el.querySelector('.sheet-body')).overflowY,
    main: getComputedStyle(el.querySelector('.page-main')).overflowY,
    log: getComputedStyle(el.querySelector('.page-log')).overflowY,
    list: getComputedStyle(el.querySelector('.page-log .log-list')).overflowY,
    bar: getComputedStyle(el.querySelector('.page-log .log-add')).position,
  }));
  // The log's heading and bar hold still; only its updates scroll, never under the bar (Starky, 2026-12-12).
  expect(look).toEqual({ body: 'hidden', main: 'auto', log: 'hidden', list: 'auto', bar: 'relative' });
  // A hairline between the still head and the writing that scrolls up to it (Starky, 2026-12-12).
  const edge = await sheet.locator('.page-cols').evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(edge).toContain('linear-gradient');
  await page.reload();
  await page.locator('#view-wall .card', { hasText: 'Manifesto lines' }).locator('.card-open').click();
  await expect.poll(() => sheet.locator('.log-entry:not(.app) .log-text').first().evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  expect(await sheet.locator('.log-entry:not(.app) .log-text').first().evaluate((el) => el.clientHeight)).toBeGreaterThan(100);
  const acts = await sheet.locator('.acts .act').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().x));
  expect(acts[1] - acts[0]).toBeLessThan(110); // the buttons sit together, not spread out
});

test('Phone: the Log tab shows the project\'s log in the wall\'s place', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/?phone');
  await newProject(page, 'Made-up phone project');
  await expect(page.locator('.project-log')).toHaveCount(0); // not at the foot of the wall
  await page.locator('.nb-tab[data-nb="log"]').click();
  await expect(page.locator('.nb-tab[data-nb="log"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#capture')).toBeHidden();
  const log = page.locator('#view-wall .project-log');
  await log.locator('#plog-words').fill('Made-up: first light test');
  await log.locator('.log-go').click();
  await expect(log.locator('.log-entry:not(.app) .log-text')).toHaveValue('Made-up: first light test');
  await page.locator('.nb-tab[data-nb="wall"]').click();
  await expect(page.locator('#capture')).toBeVisible();
  await expect(page.locator('.project-log')).toHaveCount(0);
  expect(problems).toEqual([]);
});
