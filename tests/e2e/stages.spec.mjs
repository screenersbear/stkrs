// A PROJECT'S STAGES (handoff item 9C): New stage with the names he has used, the path in the head and on the folder,
// Life of the project, one stage only, renaming and removing a stage, then Archive project and Undo. Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

const folder = (page) => page.locator('#view-wall .folder:not(.folder-new)');

async function startStage(page, name) {
  await page.locator('#project-head [data-stage-add]').click();
  await page.locator('#ask-text').fill(name);
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('#toast')).toContainText(`Stage started: ${name}.`);
}

for (const where of ['/', '/?phone']) {
  const mac = where === '/';
  test(`${mac ? 'Mac' : 'Phone'}: stages added, shown, renamed and removed; the project archived and brought back`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await page.locator('[data-new-project]').click();
    await page.keyboard.type('Made-up project');
    await page.keyboard.press('Enter');
    await expect(page.locator('#project-head .stage-path')).toContainText('Started'); // day one: one dot and a plus
    await page.locator('#capture-text').fill('Made-up: first sticker');
    await page.locator('#capture .capture-go').click();
    await page.locator('.ask [data-ask="no"]').click();

    await startStage(page, 'Mockups');
    await expect(page.locator('#project-head .st-dot')).toHaveCount(2); // the time before became Idea
    await expect(page.locator('#project-head .st-dot.now')).toHaveCount(1);
    await page.locator('#capture-text').fill('Made-up: second sticker');
    await page.locator('#capture .capture-go').click();
    await page.locator('.ask [data-ask="no"]').click();
    await page.locator('#project-head [data-stage-add]').click();
    await expect(page.locator('.ask [data-fill="Mockups"]')).toBeVisible(); // only names he has really used
    await page.locator('.ask [data-fill="Mockups"]').click();
    await expect(page.locator('#ask-text')).toHaveValue('Mockups');
    await page.locator('#ask-text').fill('Building');
    await page.locator('.ask [data-ask="yes"]').click();
    await expect(page.locator('#project-head .st-dot')).toHaveCount(3);

    // Life of the project, newest stage first.
    if (mac) await page.locator('#project-head [data-stage-pick="1"]').click();
    else await page.locator('#project-head [data-life]').click();
    const life = page.locator('#life .life');
    await expect(life).toBeVisible();
    await expect(life.locator('.life-name')).toHaveText(['Building', 'Mockups', 'Idea']);
    await expect(life.locator('.life-stage').nth(1)).toContainText('second sticker');
    await expect(life.locator('.life-stage').nth(2)).toContainText('first sticker');
    if (!mac) await life.locator('[data-stage-pick="1"]').click(); // the phone: picking one shows the wall
    await expect(page.locator('.stage-head')).toContainText('Mockups');
    await expect(page.locator('.stage-head')).toContainText('Stage 2 · 1 sticker');
    await expect(page.locator('#view-wall .card:not(.folder)')).toHaveCount(1);
    await page.locator('.stage-head [data-stage-pick=""]').click(); // All stages
    await expect(page.locator('.stage-head')).toHaveCount(0);
    await expect(page.locator('#view-wall .card:not(.folder)')).toHaveCount(2);

    // Rename, then remove by pressing twice.
    if (!mac) await page.locator('#project-head [data-life]').click();
    await page.locator('#life [data-stage-rename="1"]').click();
    await page.locator('#ask-text').fill('Sketches');
    await page.locator('.ask [data-ask="yes"]').click();
    await expect(page.locator('#life .life-name')).toHaveText(['Building', 'Sketches', 'Idea']);
    await page.locator('#life [data-stage-remove="1"]').click();
    await expect(page.locator('#life [data-stage-remove="1"]')).toHaveText('Sure? Press again');
    await page.locator('#life [data-stage-remove="1"]').click();
    await expect(page.locator('#life .life-name')).toHaveText(['Building', 'Idea']);
    await page.locator('#life [data-life-close]').click();
    await expect(page.locator('#life')).toBeHidden();
    await expect(page.locator('#project-head .st-dot')).toHaveCount(2);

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

test('Phone: the switch row and the stage path never cover the jot bar', async ({ page }) => {
  await page.goto('/?phone');
  await page.locator('[data-new-project]').click();
  await page.keyboard.type('Made-up');
  await page.keyboard.press('Enter');
  await startStage(page, 'A long made-up stage name');
  const path = await page.locator('#project-head .stage-path').boundingBox();
  const bar = await page.locator('#capture').boundingBox();
  expect(path.y + path.height).toBeLessThanOrEqual(bar.y);
  const width = await page.evaluate(() => innerWidth);
  expect(path.x + path.width).toBeLessThanOrEqual(width);
});
