// A PROJECT'S STAGES (handoff items 9C and 10): New stage with the names he has used, the Stages column (the Mac's right
// column, the phone's Stages tab), one stage only, renaming and removing a stage, then Archive project and Undo.
// Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot, started, logReady, showLog } from './_helpers.mjs';

const folder = (page) => page.locator('#view-wall .folder:not(.folder-new)');
const column = (page) => page.locator('.stage-col');
// The phone shows the column under its Stages tab; the Mac always has it at the right.
const showColumn = async (page, mac) => { if (!mac) await page.locator('.nb-tab[data-nb="log"]').click(); };
const showWall = async (page, mac) => { if (!mac) await page.locator('.nb-tab[data-nb="wall"]').click(); };

async function startStage(page, name) {
  await page.locator('.stage-col [data-stage-add]').click();
  await page.locator('#ask-text').fill(name);
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('#toast')).toContainText(`Stage started: ${name}.`);
}
async function addSticker(page, words) {
  await jot(page, words);
}

for (const where of ['/', '/?phone']) {
  const mac = where === '/';
  test(`${mac ? 'Mac' : 'Phone'}: stages added, shown, renamed and removed; the project archived and brought back`, async ({ page, baseURL }, info) => {
    test.skip(mac && info.project.name !== 'desktop-chrome', 'the Mac column needs a wide window');
    const problems = watch(page, new URL(baseURL).origin);
    if (mac) await page.setViewportSize({ width: 1300, height: 860 });
    await page.goto(where);
    await started(page);
    await page.locator('[data-new-project]').click();
    await page.keyboard.type('Made-up project');
    await page.keyboard.press('Enter');
    if (mac) await expect(page.locator('#project-head .stage-path')).toHaveCount(0); // handoff 10: no Stages block in the head
    else await expect(page.locator('#project-head .stage-path')).toContainText('Started');
    await addSticker(page, 'Made-up: first sticker');

    await showColumn(page, mac);
    await expect(column(page).locator('.sc-name')).toHaveText(['Started']); // day one: Started, Next stage beside it
    await startStage(page, 'Mockups');
    await expect(column(page).locator('.sc-name')).toHaveText(['Mockups', 'Idea']); // the time before became Idea
    await showWall(page, mac);
    await addSticker(page, 'Made-up: second sticker');
    await showColumn(page, mac);
    await column(page).locator('[data-stage-add]').click();
    await expect(page.locator('.ask [data-fill="Mockups"]')).toBeVisible(); // only names he has really used
    await page.locator('.ask [data-fill="Mockups"]').click();
    await expect(page.locator('#ask-text')).toHaveValue('Mockups');
    await page.locator('#ask-text').fill('Building');
    await page.locator('.ask [data-ask="yes"]').click();
    await expect(column(page).locator('.sc-name')).toHaveText(['Building', 'Mockups', 'Idea']);
    await expect(column(page).locator('.sc-stage').nth(1)).toContainText('second sticker');
    await expect(column(page).locator('.sc-stage').nth(2)).toContainText('first sticker');
    await expect(column(page).locator('.sc-stage.now')).toContainText('From ');

    // Pressing a stage shows only it (the phone goes to the wall), and All stages clears it.
    await column(page).locator('[data-stage-pick="1"]').click();
    await expect(page.locator('.stage-head')).toContainText('Mockups');
    await expect(page.locator('.stage-head')).toContainText('Stage 2 · 1 sticker');
    await expect(page.locator('#view-wall .card:not(.folder)')).toHaveCount(1);
    if (mac) await expect(column(page).locator('[data-stage-pick="1"]')).toHaveAttribute('aria-pressed', 'true');
    if (mac) { // the notebook is filtered too
      await page.locator('.nb-tab[data-nb="notebook"]').click();
      await expect(page.locator('.nb-sticker')).toHaveCount(1);
      await page.locator('.nb-tab[data-nb="wall"]').click();
    }
    await page.locator('.stage-head [data-stage-pick=""]').click(); // All stages
    await expect(page.locator('.stage-head')).toHaveCount(0);
    await expect(page.locator('#view-wall .card:not(.folder)')).toHaveCount(2);

    // Rename, then remove by pressing twice.
    await showColumn(page, mac);
    await column(page).locator('[data-stage-rename="1"]').click();
    await page.locator('#ask-text').fill('Sketches');
    await page.locator('.ask [data-ask="yes"]').click();
    await expect(column(page).locator('.sc-name')).toHaveText(['Building', 'Sketches', 'Idea']);
    await column(page).locator('[data-stage-remove="1"]').click();
    await expect(column(page).locator('[data-stage-remove="1"]')).toHaveText('Sure? Press again');
    await column(page).locator('[data-stage-remove="1"]').click();
    await expect(column(page).locator('.sc-name')).toHaveText(['Building', 'Idea']);

    // Kept across a reload, and shown on the folder.
    await page.reload();
    await expect(folder(page).locator('.folder-stage')).toContainText('Building');
    await expect(folder(page).locator('.folder-stage .st-dot')).toHaveCount(2);

    // Archive project: the folder and its stickers leave the wall together; Undo brings them back.
    await folder(page).locator('.card-open').click();
    await page.locator('[data-proj="settings"]').click();
    await page.locator('[data-set="archive"]').click();
    await page.locator('.ask [data-choice="video"]').click();
    await page.locator('.ask [data-ask="yes"]').click();
    await expect(page.locator('#project-head')).toBeHidden();
    await expect(folder(page)).toHaveCount(0);
    await expect(page.locator('#view-wall .card', { hasText: 'Made-up: first sticker' })).toHaveCount(0);
    await page.locator('#toast button', { hasText: 'Undo' }).click();
    await expect(folder(page)).toHaveCount(1);
    expect(problems).toEqual([]);
  });
}

test('Phone: the stage path in the head opens the Stages tab, and never covers the jot bar', async ({ page }) => {
  await page.goto('/?phone');
  await started(page);
  await page.locator('[data-new-project]').click();
  await page.keyboard.type('Made-up');
  await page.keyboard.press('Enter');
  await page.locator('#project-head [data-stage-add]').click(); // its plus starts a stage too
  await page.locator('#ask-text').fill('A long made-up stage name');
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('#project-head .stage-path')).toContainText('A long made-up stage name'); // drawn again first
  await expect(page.locator('.ask')).toHaveCount(0);
  const path = await page.locator('#project-head .stage-path').boundingBox();
  const bar = await page.locator('#capture').boundingBox();
  expect(path.y + path.height).toBeLessThanOrEqual(bar.y);
  const width = await page.evaluate(() => innerWidth);
  expect(path.x + path.width).toBeLessThanOrEqual(width);
  await page.locator('#project-head [data-life]').click();
  await expect(page.locator('.nb-tab[data-nb="log"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.stage-col .sc-name').first()).toHaveText('A long made-up stage name');
});

test('Mac: a page\'s updates show in their stage, and its own log is unchanged', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the Mac column');
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto('/');
  await started(page);
  await page.locator('[data-new-project]').click();
  await page.keyboard.type('Made-up page project');
  await page.keyboard.press('Enter');
  await jot(page, 'Made-up: the page', { asPage: true });
  await startStage(page, 'Shoot');
  await expect(page.locator('#view-wall .card', { hasText: 'Made-up: the page' })).toHaveCount(0); // handoff 17: the new stage alone
  await page.locator('.stage-head [data-stage-pick=""]').click(); // All stages
  await page.locator('#view-wall .card', { hasText: 'Made-up: the page' }).locator('.card-open').click();
  await showLog(page); // handoff 22: a new page's log starts with the Update ring
  for (const words of ['Made-up: one', 'Made-up: two', 'Made-up: three']) {
    await logReady(page);
    await page.locator('.sheet #log-words').fill(words);
    await page.locator('.sheet #log-words').press('Enter');
  }
  await expect(page.locator('.sheet .page-log > .sh')).toHaveText('Log · 3 updates'); // the page's own log, as before
  await expect(page.locator('.sheet [data-stage-add], .sheet .stage-col')).toHaveCount(0); // no stage controls inside a page
  await page.locator('.sheet [data-act="close"]').click();
  const shoot = page.locator('.stage-col .sc-stage.now');
  await expect(shoot.locator('.sc-open > span')).toHaveText(['Made-up: three', 'Made-up: two', 'Made-up: one']);
  await expect(page.locator('.stage-col .sc-stage').nth(1)).toContainText('Made-up: the page'); // made in Idea
  await shoot.locator('.sc-open').first().click(); // opens the page
  await expect(page.locator('.sheet .page-log')).toBeVisible();
});
