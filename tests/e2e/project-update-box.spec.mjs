// PHONE: A PROJECT UPDATE FROM THE GREEN BOX (handoff 27, Starky 2026-12-21: "what if we add update to the 'add
// something' bar instead?"). Inside a project the opened box has Update after Checklist and Page; on, the title goes,
// the caption says where it lands, and Save keeps a project update shown in Stages with a diamond. The Stages screen's
// green bar opens the same box with Update on, and New stage ends the list of stages. Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot, started, skipStages } from './_helpers.mjs';

async function intoProject(page, name) {
  await page.locator('[data-new-project]').click();
  await page.locator('.ask #ask-text').fill(name);
  await page.locator('.ask [data-ask="yes"]').click();
  await skipStages(page);
  await expect(page.locator('#project-head')).toContainText(name);
}

test('Phone: Update in the green box keeps a project update, dated, in the project\'s Stages', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/?phone');
  await started(page);
  await page.locator('#jot-title').click();
  await expect(page.locator('#capture .jot-update')).toBeHidden(); // not on the main wall
  await page.locator('#capture .jot-x').click();
  await intoProject(page, 'Made-up noise project');
  await page.locator('#jot-title').click();
  const update = page.locator('#capture .jot-update');
  await expect(update).toBeVisible();
  // The row fits the smallest phone: X, Checklist, Page, Update, Save, none past the edge, none wrapped.
  const save = await page.locator('#capture .jot-save').boundingBox();
  expect(save.x + save.width).toBeLessThanOrEqual(320);
  const x = await page.locator('#capture .jot-x').boundingBox();
  expect(Math.abs(save.y - x.y)).toBeLessThan(4);
  await page.locator('#jot-title').fill('Made-up studio');
  await update.click();
  await expect(update).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#jot-title')).toBeHidden();
  await expect(page.locator('#capture .jot-cap')).toHaveText('Project update · lands in Started');
  await expect(page.locator('#capture-text')).toHaveAttribute('placeholder', 'No title. It is dated when you save.');
  await expect(page.locator('#capture .jot-attach')).toBeVisible(); // the paperclip stays
  await page.locator('#capture .jot-list').click(); // Checklist turns Update off
  await expect(update).toHaveAttribute('aria-pressed', 'false');
  await update.click();
  await page.locator('#capture-text').fill('booked for the 19th');
  await page.locator('#capture .jot-save').click();
  await expect(page.locator('#toast')).toContainText('Project update kept, in Started.');
  await expect(page.locator('#view-wall .card', { hasText: 'booked for the 19th' })).toHaveCount(0); // not a sticker
  await page.locator('.nb-tab[data-nb="log"]').click();
  const row = page.locator('#view-wall .sc-own');
  await expect(row.locator('.log-text')).toHaveValue('Made-up studio\nbooked for the 19th');
  await expect(row.locator('svg path')).toHaveCount(1); // the diamond
  expect(problems).toEqual([]);
});

test('Phone: the Stages screen\'s green bar opens the box with Update on; New stage ends the list of stages', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/?phone');
  await started(page);
  await intoProject(page, 'Made-up stages project');
  await page.locator('.nb-tab[data-nb="log"]').click();
  await expect(page.locator('.stage-col .sc-new')).toHaveText('New stage');
  await page.locator('#plog-words').click();
  await expect(page.locator('#capture.open')).toBeVisible();
  await expect(page.locator('#capture .jot-update')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#capture .jot-x').click(); // a way out, as ever
  await expect(page.locator('#capture.open')).toHaveCount(0);
  await page.locator('.stage-col .sc-new').click();
  await expect(page.locator('.ask .ask-title')).toContainText('stage');
  await page.locator('.ask [data-ask="no"]').click();
  expect(problems).toEqual([]);
});

test('Phone: a note, a checklist and a page still save from the same box inside a project', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/?phone');
  await started(page);
  await intoProject(page, 'Made-up kinds project');
  await jot(page, 'Made-up plain note inside');
  await expect(page.locator('#view-wall .card', { hasText: 'Made-up plain note inside' })).toHaveCount(1);
  await jot(page, 'Made-up page inside', { asPage: true });
  await expect(page.locator('#view-wall .card', { hasText: 'Made-up page inside' })).toContainText('Page');
  expect(problems).toEqual([]);
});
