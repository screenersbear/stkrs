// MOVE TO A STAGE (handoff item 13): in Move, a note or page inside a project with more than one stage can be pinned
// to one of them, whatever its date; By date puts it back; renaming keeps it; removing the stage unpins it.
// Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

const column = (page) => page.locator('.stage-col');
const showColumn = async (page, mac) => { if (!mac) await page.locator('.nb-tab[data-nb="log"]').click(); };
const showWall = async (page, mac) => { if (!mac) await page.locator('.nb-tab[data-nb="wall"]').click(); };

async function startStage(page, name) {
  await page.locator('.stage-col [data-stage-add]').click();
  await page.locator('#ask-text').fill(name);
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('#toast')).toContainText(`Stage started: ${name}.`);
}
async function openMove(page, words) {
  await page.locator('#view-wall .card', { hasText: words }).locator('.card-open').click();
  await page.locator('.sheet .acts [data-act="move"]').click();
}
const stageRows = (page) => page.locator('.sheet .stage-picks .pick');
const close = async (page) => { await page.locator('.sheet [data-act="close"]').click(); await expect(page.locator('.sheet')).toBeHidden(); };
const stageItems = (page, name) => column(page).locator('.sc-stage', { has: page.locator('.sc-name', { hasText: new RegExp(`^${name}$`) }) }).locator('.sc-open');

for (const where of ['/', '/?phone']) {
  const mac = where === '/';
  test(`${mac ? 'Mac' : 'Phone'}: pin a page to a stage, rename the stage, back by date, pin again and remove the stage`, async ({ page, baseURL }, info) => {
    test.skip(mac && info.project.name !== 'desktop-chrome', 'the Mac column needs a wide window');
    const problems = watch(page, new URL(baseURL).origin);
    if (mac) await page.setViewportSize({ width: 1300, height: 860 });
    await page.goto(where);
    // A note on the main wall: Move shows no Stage list.
    await page.locator('#capture-text').fill('Made-up loose note');
    await page.locator('#capture .capture-go').click();
    await page.locator('.ask [data-ask="no"]').click();
    await openMove(page, 'Made-up loose note');
    await expect(page.locator('.sheet .move-panel')).toBeVisible();
    await expect(stageRows(page)).toHaveCount(0);
    await close(page);

    await page.locator('#view-wall [data-new-project]').click();
    await page.keyboard.type('Made-up pin project');
    await page.keyboard.press('Enter');
    await page.locator('#capture-text').fill('Made-up shoot page');
    await page.locator('#capture .capture-go').click();
    await page.locator('.ask [data-ask="no"]').click();
    // One stage only: no Stage list.
    await openMove(page, 'Made-up shoot page');
    await expect(page.locator('.sheet .move-panel')).toBeVisible();
    await expect(stageRows(page)).toHaveCount(0);
    await close(page);

    await showColumn(page, mac);
    await startStage(page, 'Shoot');
    await startStage(page, 'Creation');
    await showWall(page, mac);
    await openMove(page, 'Made-up shoot page');
    await expect(stageRows(page).locator('span')).toHaveText(['By date', 'Creation', 'Shoot', 'Idea']);
    await expect(stageRows(page).first()).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.sheet .pin-why')).toHaveText('here by date');
    await stageRows(page).filter({ hasText: 'Shoot' }).click();
    await expect(page.locator('#toast')).toContainText('In Shoot, whatever its date.');
    await close(page);
    await showColumn(page, mac);
    await expect(stageItems(page, 'Shoot')).toHaveText([/Made-up shoot page/]);
    await expect(stageItems(page, 'Idea')).toHaveCount(0);

    // Rename the stage: the page stays in it.
    await column(page).locator('[data-stage-rename="1"]').click();
    await page.locator('#ask-text').fill('Studio');
    await page.locator('.ask [data-ask="yes"]').click();
    await expect(stageItems(page, 'Studio')).toHaveText([/Made-up shoot page/]);
    await showWall(page, mac);
    await openMove(page, 'Made-up shoot page');
    await expect(stageRows(page).filter({ hasText: 'Studio' })).toHaveAttribute('aria-pressed', 'true');
    // By date: back where its date puts it.
    await stageRows(page).filter({ hasText: 'By date' }).click();
    await expect(page.locator('#toast')).toContainText('Back where its date puts it.');
    await close(page);
    await showColumn(page, mac);
    await expect(stageItems(page, 'Idea')).toHaveText([/Made-up shoot page/]);

    // Pin it again, then remove that stage: it goes back to its date.
    await showWall(page, mac);
    await openMove(page, 'Made-up shoot page');
    await stageRows(page).filter({ hasText: 'Studio' }).click();
    await close(page);
    await showColumn(page, mac);
    await expect(stageItems(page, 'Studio')).toHaveText([/Made-up shoot page/]);
    await column(page).locator('[data-stage-remove="1"]').click();
    await column(page).locator('[data-stage-remove="1"]').click();
    await expect(page.locator('#toast')).toContainText('Stage removed.');
    await expect(stageItems(page, 'Idea')).toHaveText([/Made-up shoot page/]);
    await showWall(page, mac);
    await openMove(page, 'Made-up shoot page');
    await expect(stageRows(page).first()).toHaveAttribute('aria-pressed', 'true');
    expect(problems).toEqual([]);
  });
}
