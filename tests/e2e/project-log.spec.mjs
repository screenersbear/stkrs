// A PROJECT'S UPDATES (Starky, 2026-12-12), in the Stages column since handoff 10: on the Mac down the right of the
// project's wall; on the phone under the Stages tab. Made-up projects only.
import { test, expect } from '@playwright/test';
import { addStage, watch, started, logReady, skipStages } from './_helpers.mjs';

async function newProject(page, name) {
  await page.locator('[data-new-project]').click();
  await page.keyboard.type(name);
  await page.keyboard.press('Enter');
  await skipStages(page);
  await expect(page.locator('#project-head .project-name')).toContainText(name);
}

test('Mac: the Stages column beside the wall keeps project updates; New stage writes no line; the description stays apart', async ({ page, baseURL }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the Mac look; the phone has its own test below');
  const problems = watch(page, new URL(baseURL).origin);
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto('/');
  await started(page);
  await newProject(page, 'Made-up log project');
  const col = page.locator('#plog .stage-col');
  await expect(col).toBeVisible();
  await expect(col.locator('> .sh')).toHaveText('Stages');
  const wallBox = await page.locator('#view-wall').boundingBox();
  const colBox = await col.boundingBox();
  expect(colBox.x).toBeGreaterThan(wallBox.x + wallBox.width - 2); // down the right, beside the wall
  const capture = await page.locator('#capture').boundingBox();
  const head = await page.locator('#project-head').boundingBox();
  expect(capture.y - (head.y + head.height)).toBeLessThan(40); // "Add to this project" moved up under the head

  await col.locator('#plog-words').fill('Made-up: booked the studio');
  await col.locator('#plog-words').press('Enter');
  await expect(col.locator('#plog-words')).toHaveValue('');
  await expect(col.locator('.sc-own .log-text')).toHaveValue('Made-up: booked the studio');

  await addStage(page, 'Shoot');
  await expect(col.locator('.sc-name')).toHaveText(['Shoot']); // the new stage's own log
  await expect(col).not.toContainText('Next stage: Shoot'); // no "Next stage: Shoot" line any more
  await col.locator('#plog-words').fill('Made-up: shoot went well');
  await col.locator('#plog-words').press('Enter');
  await expect(col.locator('.log-text')).toHaveValue('Made-up: shoot went well'); // it lands in the stage he is on
  await col.locator('.sc-go', { hasText: 'All stages' }).click();
  await expect(col.locator('.sc-name')).toHaveText(['Shoot', 'Started']); // the whole project in one run

  await page.locator('#project-head [data-proj="settings"]').click();
  await expect(page.locator('#set-words')).toHaveValue('');
  await page.locator('#set-words').fill('Made-up description');
  await page.locator('.project-set [data-set="save"]').click();
  await expect(page.locator('#toast')).toContainText('Project saved.'); // kept before the reload, never cut off mid-save
  await expect(col.locator('.log-text')).toHaveCount(2); // the updates kept
  await page.reload();
  await page.locator('#view-wall .folder', { hasText: 'Made-up log project' }).locator('.card-open').click();
  await expect(page.locator('#plog .log-text')).toHaveValue('Made-up: shoot went well'); // back on the stage he was on
  await page.locator('#plog [data-log="drop"]').click();
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('#plog .log-text')).toHaveCount(0);
  await page.locator('#plog .sc-go', { hasText: 'All stages' }).click();
  await expect(page.locator('#plog .log-text')).toHaveValue('Made-up: booked the studio');
  await page.locator('#project-head [data-proj="back"]').click();
  await expect(page.locator('#plog')).toBeHidden();
  await expect(page.locator('#view-wall .folder', { hasText: 'Made-up log project' })).toContainText('Made-up description');
  expect(problems).toEqual([]);
});

test('Mac: an open page holds its head still while the writing and the log scroll on their own', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the phone opens a note over the whole screen');
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto('/');
  await started(page);
  await page.locator('#view-wall .card', { hasText: 'Manifesto lines' }).locator('.card-open').click();
  const sheet = page.locator('.sheet');
  await expect(sheet.locator('.page-log')).toBeVisible();
  // A long update shows whole, with no words hidden inside its box (Starky, 2026-12-12).
  const long = 'Made-up: '.concat('a long update that wraps over many lines in the narrow log column. '.repeat(8));
  await logReady(page);
  await sheet.locator('#log-words').fill(long);
  await sheet.locator('#log-words').press('Enter');
  const kept = sheet.locator('.log-entry:not(.app) .log-text').first();
  await expect(kept).toHaveValue(long.trim());
  const look = await sheet.evaluate((el) => ({
    body: getComputedStyle(el.querySelector('.sheet-body')).overflowY,
    main: getComputedStyle(el.querySelector('.page-main')).overflowY,
    log: getComputedStyle(el.querySelector('.page-log')).overflowY,
    list: getComputedStyle(el.querySelector('.page-log .phase-body') ?? el.querySelector('.page-log .log-list')).overflowY, // a log in parts scrolls its parts (20)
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

test('Phone: the Stages tab shows the stages and project updates in the wall\'s place', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/?phone');
  await started(page);
  await newProject(page, 'Made-up phone project');
  await expect(page.locator('.project-log')).toHaveCount(0); // not at the foot of the wall
  await page.locator('.nb-tab[data-nb="log"]').click();
  await expect(page.locator('.nb-tab[data-nb="log"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#capture')).toBeHidden();
  const log = page.locator('#view-wall .project-log');
  await log.locator('#plog-words').click(); // the green box opens with Update on (handoff 27)
  await expect(page.locator('#capture .jot-update')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#capture-text').fill('Made-up: first light test');
  await page.locator('#capture .jot-save').click();
  await expect(log.locator('.sc-own .log-text')).toHaveValue('Made-up: first light test');
  await expect(page.locator('.nb-tab[data-nb="log"]')).toHaveText('Stages');
  await expect(log.locator('.sc-name')).toHaveText(['Started']);
  await page.locator('.nb-tab[data-nb="wall"]').click();
  await expect(page.locator('#capture')).toBeVisible();
  await expect(page.locator('.project-log')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('Mac: the Stages column\'s line runs the full height, even when the stages are short', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the Mac look');
  await page.setViewportSize({ width: 1400, height: 1100 });
  await page.goto('/');
  await started(page);
  await newProject(page, 'Made-up short project');
  const col = page.locator('#plog .stage-col');
  await expect(col).toBeVisible();
  await expect(col).toHaveCSS('border-left-width', '1px');
  const side = await page.locator('#plog').boundingBox();
  const box = await col.boundingBox();
  expect(Math.abs(box.y - side.y)).toBeLessThan(2); // from the band
  expect(Math.abs(box.y + box.height - (side.y + side.height))).toBeLessThan(2); // to the bottom (Starky, 2026-12-13)
});
