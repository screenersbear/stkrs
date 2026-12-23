// A PROJECT INSIDE A PROJECT (Starky, 2026-12-21: "allow nest of projects in wall"). Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot, started, skipStages } from './_helpers.mjs';

const folder = (page, name) => page.locator('#view-wall .folder[data-project]', { hasText: name });
const card = (page, words) => page.locator('#view-wall .card:not(.folder)', { hasText: words });
const title = (page) => page.locator('#project-head .project-name b');
const back = (page) => page.locator('[data-proj="back"]').click();
async function make(page, name) {
  await started(page);
  await page.locator('#view-wall [data-new-project]').click();
  await page.locator('#ask-text').fill(name);
  await page.keyboard.press('Enter');
  await skipStages(page);
  await expect(title(page)).toHaveText(name);
}

for (const where of ['/', '/?phone']) {
  const on = where === '/' ? 'Mac' : 'Phone';
  test(`${on}: a project made inside a project shows there, back goes up one, and search looks all the way down`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await make(page, 'Made-up studio');
    await make(page, 'Made-up shoots');
    await expect(page.locator('#project-head .sh').first()).toHaveText('In Made-up studio');
    await jot(page, 'Made-up pier at dusk');
    await expect(card(page, 'pier at dusk')).toHaveCount(1);
    await back(page);
    await expect(title(page)).toHaveText('Made-up studio');
    await expect(folder(page, 'Made-up shoots').locator('.folder-foot > span').first()).toHaveText('1 sticker');
    await expect(card(page, 'pier at dusk')).toHaveCount(0);
    if (on === 'Mac') { // the phone's project head takes the search button's place
      await page.locator('#search-btn').click();
      await page.locator('#find-text').fill('pier');
      await expect(card(page, 'pier at dusk')).toHaveCount(1);
      await page.locator('#search-btn').click();
    }
    await back(page);
    await expect(page.locator('#project-head')).toBeHidden();
    await expect(folder(page, 'Made-up shoots')).toHaveCount(0); // only inside the studio
    await expect(folder(page, 'Made-up studio').locator('.folder-foot > span').first()).toHaveText('0 stickers · 1 project');
    await page.reload();
    await folder(page, 'Made-up studio').locator('.card-open').click(); // kept
    await expect(folder(page, 'Made-up shoots')).toHaveCount(1);
    expect(problems).toEqual([]);
  });

  test(`${on}: Move puts a project in another, Undo takes it out, and deleting the outer one keeps what is in it`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await make(page, 'Made-up alone');
    await page.locator('[data-proj="settings"]').click();
    await page.locator('[data-set="move"]').click();
    await expect(page.locator('#toast')).toContainText('no other project');
    await back(page);
    await make(page, 'Made-up studio');
    await back(page);

    await folder(page, 'Made-up alone').hover();
    await page.mouse.down();
    await page.waitForTimeout(800);
    await page.mouse.up();
    await page.locator('.hold-menu [data-hold="move"]').click();
    await page.locator('.ask [data-ask-pick]', { hasText: 'Made-up studio' }).click();
    await expect(page.locator('#toast')).toContainText('Moved into Made-up studio.');
    await expect(folder(page, 'Made-up alone')).toHaveCount(0);
    await page.locator('#toast .toast-act').click();
    await expect(folder(page, 'Made-up alone')).toHaveCount(1);

    await folder(page, 'Made-up alone').locator('.card-open').click();
    await page.locator('[data-proj="settings"]').click();
    await page.locator('[data-set="move"]').click();
    await page.locator('.ask [data-ask-pick]', { hasText: 'Made-up studio' }).click();
    await expect(page.locator('#project-head .sh').first()).toHaveText('In Made-up studio');
    await back(page);
    await expect(title(page)).toHaveText('Made-up studio');

    await page.locator('[data-proj="settings"]').click();
    await page.locator('[data-set="delete"]').click();
    await page.locator('.ask [data-ask-pick="keep"]').click();
    await expect(folder(page, 'Made-up studio')).toHaveCount(0);
    await expect(folder(page, 'Made-up alone')).toHaveCount(1);
    expect(problems).toEqual([]);
  });
}
