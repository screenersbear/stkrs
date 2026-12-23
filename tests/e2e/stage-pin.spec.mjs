// MOVE TO A STAGE (handoff items 13 and 29): in Move, a note or page inside a project with more than one stage can be
// put in another; it stays there, through a rename, until he moves it. Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot, makeProject, openMove as moveOpen } from './_helpers.mjs';

const showStages = async (page, mac) => { if (!mac) await page.locator('.nb-tab[data-nb="log"]').click(); };
const showWall = async (page, mac) => { if (!mac) await page.locator('.nb-tab[data-nb="wall"]').click(); };
async function openMove(page, words) {
  await page.locator('#view-wall .card', { hasText: words }).locator('.card-open').click();
  await moveOpen(page);
  await expect(page.locator('.sheet .move-panel')).toBeVisible();
}
const stageRows = (page) => page.locator('.sheet .stage-picks .pick');
const close = async (page) => { await page.locator('.sheet [data-act="close"]').click(); await expect(page.locator('.sheet')).toBeHidden(); };

for (const where of ['/', '/?phone']) {
  const mac = where === '/';
  test(`${mac ? 'Mac' : 'Phone'}: Move puts a page in another stage, and a renamed stage keeps it`, async ({ page, baseURL }, info) => {
    test.skip(mac && info.project.name !== 'desktop-chrome', 'the Mac panel needs a wide window');
    const problems = watch(page, new URL(baseURL).origin);
    if (mac) await page.setViewportSize({ width: 1300, height: 860 });
    await page.goto(where);
    await jot(page, 'Made-up loose note'); // on the main wall: Move shows no stages
    await openMove(page, 'Made-up loose note');
    await expect(stageRows(page)).toHaveCount(0);
    await close(page);
    await makeProject(page, 'Made-up single'); // one stage only: none either
    await jot(page, 'Made-up alone');
    await openMove(page, 'Made-up alone');
    await expect(stageRows(page)).toHaveCount(0);
    await close(page);
    await page.locator('[data-proj="back"]').click();

    await makeProject(page, 'Made-up pin project', ['Idea', 'Shoot', 'Creation']);
    await jot(page, 'Made-up shoot page');
    await openMove(page, 'Made-up shoot page');
    await expect(stageRows(page).locator('span')).toHaveText(['Idea', 'Shoot', 'Creation']);
    await expect(stageRows(page).first()).toHaveAttribute('aria-pressed', 'true');
    await stageRows(page).filter({ hasText: 'Shoot' }).click();
    await expect(page.locator('#toast')).toContainText('Moved to Shoot.');
    await close(page);
    await expect(page.locator('#view-wall .card:not(.folder)')).toHaveCount(0); // he is still on Idea
    await page.locator('#project-head .st-go').nth(1).click();
    await expect(page.locator('#view-wall .card:not(.folder)')).toHaveCount(1);

    await showStages(page, mac);
    await page.locator('.stage-col [data-stage-rename="1"]').click();
    await page.locator('#ask-text').fill('Studio');
    await page.locator('.ask [data-ask="yes"]').click();
    await expect(page.locator('.stage-col .sc-name')).toHaveText('Studio');
    await expect(page.locator('.stage-col .sc-open')).toHaveText([/Made-up shoot page/]);
    await showWall(page, mac);
    await openMove(page, 'Made-up shoot page');
    await expect(stageRows(page).filter({ hasText: 'Studio' })).toHaveAttribute('aria-pressed', 'true');
    expect(problems).toEqual([]);
  });
}
