// NAME ITS STAGES, AND THE STAGE LINE (item 29): the sheet over a new project (typed, one name, Skip, Cancel, a name he
// used before), the line fitting the smallest phone with nine stages and a long name, and the "Where it started" tag.
// Made-up notes only.
import { test, expect } from '@playwright/test';
import { addStage, makeProject, started, watch } from './_helpers.mjs';

const line = (page) => page.locator('#project-head .stage-line');
const sheet = (page) => page.locator('.name-stages');
const folders = (page) => page.locator('#view-wall .folder:not(.folder-new)');
async function toSheet(page, name) {
  await page.locator('#view-wall [data-new-project]').click();
  await page.locator('#ask-text').fill(name);
  await page.keyboard.press('Enter');
  await expect(sheet(page).locator('input').first()).toBeFocused();
}

for (const where of ['/', '/?phone']) {
  const on = where === '/' ? 'Mac' : 'Phone';
  test(`${on}: one name, Skip, Cancel, and a name used before`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await started(page);
    await toSheet(page, 'Made-up one');
    await page.keyboard.type('The hook'); // one name, then Start project
    await sheet(page).locator('[data-ns="start"]').click();
    await expect(line(page)).toContainText('Stage 1 of 1');
    await expect(line(page)).toContainText('The hook');
    await page.locator('[data-proj="back"]').click();

    await toSheet(page, 'Made-up two'); // Skip: the one stage, Started
    await sheet(page).locator('[data-ns="skip"]').click();
    await expect(line(page)).toContainText('Started');
    await page.locator('[data-proj="back"]').click();
    await expect(folders(page)).toHaveCount(2);

    await toSheet(page, 'Made-up never'); // Cancel, and Escape: no project after all
    await sheet(page).locator('[data-ns="cancel"]').click();
    await expect(page.locator('#project-head')).toBeHidden();
    await toSheet(page, 'Made-up never');
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toHaveCount(0);
    await expect(folders(page)).toHaveCount(2);

    await toSheet(page, 'Made-up three'); // the names he has used, never Started; one more line for the next
    await expect(sheet(page).locator('[data-use]')).toHaveText(['The hook']);
    await sheet(page).locator('[data-use]').click();
    await expect(sheet(page).locator('input').first()).toHaveValue('The hook');
    await expect(sheet(page).locator('[data-use]')).toHaveCount(0);
    await sheet(page).locator('[data-ns="more"]').click();
    await page.keyboard.type('The edit');
    await sheet(page).locator('[data-ns="start"]').click();
    await expect(line(page)).toContainText('Stage 1 of 2');
    expect(problems).toEqual([]);
  });
}

for (const [name, where, width] of [['smallest phone', '/?phone', 320], ['narrow Mac window', '/', 390], ['Mac', '/', 1300]]) {
  test(`the stage line fits: nine stages and a long name, ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto(where);
    await started(page);
    await makeProject(page, 'Made-up long project name that goes on', ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight']);
    if (where !== '/') await page.locator('.nb-tab[data-nb="log"]').click();
    await addStage(page, 'Supercalifragilistic expialidocious');
    await expect(line(page)).toContainText('Stage 9 of 9'); // he goes to the new stage
    const box = (sel) => page.locator(`#project-head ${sel}`).boundingBox();
    const [words, dots, plus, nb, set] = [await box('.st-name'), await box('.st-dots'), await box('.stage-add'), await box('.nb-switch'), await box('[data-proj="settings"]')];
    expect(words.width).toBeGreaterThan(60);
    expect(words.x + words.width).toBeLessThanOrEqual(dots.x + 1);
    expect(plus.x + plus.width).toBeLessThanOrEqual(width);
    const apart = (a, b) => a.x + a.width <= b.x + 1 || b.x + b.width <= a.x + 1 || a.y + a.height <= b.y + 1 || b.y + b.height <= a.y + 1;
    for (const [a, b] of [[words, nb], [dots, nb], [plus, set], [words, set]]) expect(apart(a, b)).toBe(true);
    await line(page).locator('.st-go').first().click(); // the first stage is always one press away
    await expect(line(page)).toContainText('Stage 1 of 9');
  });
}

test('Phone: the stage line\'s name opens the Stages tab, and the line never covers the jot bar', async ({ page }) => {
  await page.goto('/?phone');
  await started(page);
  await makeProject(page, 'Made-up', ['A long made-up stage name']);
  const at = await line(page).boundingBox();
  const bar = await page.locator('#capture').boundingBox();
  expect(at.y + at.height).toBeLessThanOrEqual(bar.y);
  await page.locator('#project-head .st-name').click();
  await expect(page.locator('.nb-tab[data-nb="log"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.stage-col .sc-name')).toHaveText('A long made-up stage name');
});

test('Mac: every stage\'s name shows beside its dot when there is room; the Stages heading is ink and big', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the Mac look');
  await page.setViewportSize({ width: 1600, height: 860 }); // room to spare: text is a few px wider on some computers
  await page.goto('/');
  await started(page);
  await makeProject(page, 'Made-up', ['Idea', 'Look', 'Shoot']);
  await expect(line(page).locator('.st-go span', { hasText: 'Shoot' })).toBeVisible();
  await page.setViewportSize({ width: 1000, height: 860 });
  await expect(line(page).locator('.st-go span', { hasText: 'Shoot' })).toBeHidden(); // only the dots, and the name he is on
  await expect(line(page).locator('.st-name b')).toBeVisible();
  const size = await page.locator('.stage-col > h3.sh').evaluate((h) => parseFloat(getComputedStyle(h).fontSize));
  expect(size).toBeGreaterThanOrEqual(15);
});
