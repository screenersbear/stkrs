// A PROJECT OPENS ON ITS CURRENT STAGE (handoff 17): the newest stage is the default view, a new stage shows at once
// (empty, saying so), All stages or an older stage last only until he leaves, and something added while an older stage
// is shown lands in the current one, which the view goes to. Long stage names never run under All stages.
// Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot } from './_helpers.mjs';

const cards = (page) => page.locator('#view-wall .card:not(.folder)');
const folder = (page) => page.locator('#view-wall .folder:not(.folder-new)');
const showColumn = async (page, mac) => { if (!mac) await page.locator('.nb-tab[data-nb="log"]').click(); };

async function newProject(page, name) {
  await page.locator('[data-new-project]').click();
  await page.keyboard.type(name);
  await page.keyboard.press('Enter');
}
async function startStage(page, mac, name) {
  await showColumn(page, mac);
  await page.locator('.stage-col [data-stage-add]').click();
  await page.locator('#ask-text').fill(name);
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('#toast')).toContainText(`Stage started: ${name}.`);
}
async function leaveAndReopen(page) {
  await page.locator('#project-head [data-proj="back"]').click();
  await folder(page).locator('.card-open').click();
}

for (const where of ['/', '/?phone']) {
  const mac = where === '/';
  test(`${mac ? 'Mac' : 'Phone'}: the project shows its current stage first, and comes back to it`, async ({ page, baseURL }, info) => {
    test.skip(mac && info.project.name !== 'desktop-chrome', 'the Mac column needs a wide window');
    const problems = watch(page, new URL(baseURL).origin);
    if (mac) await page.setViewportSize({ width: 1300, height: 860 });
    await page.goto(where);
    await newProject(page, 'Made-up current');
    await jot(page, 'Made-up: idea sticker');
    await expect(cards(page)).toHaveCount(1); // no stages yet: everything
    await expect(page.locator('.stage-head')).toHaveCount(0);

    await startStage(page, mac, 'Shoot');
    if (!mac) await expect(page.locator('.nb-tab[data-nb="log"]')).toHaveAttribute('aria-pressed', 'true'); // the phone stays on Stages
    if (!mac) await page.locator('.nb-tab[data-nb="wall"]').click();
    await expect(page.locator('.stage-head')).toContainText('Stage 2 · 0 stickers'); // the new stage at once, empty
    await expect(page.locator('.stage-head b')).toHaveText('Shoot');
    if (mac) { // a wide window: the Stages column is on the right (in a narrow one, below; 2026-12-17)
      await expect(page.locator('.stage-empty')).toContainText('Nothing in this stage yet.Earlier stages are ');
      await expect(page.locator('.stage-empty .on-right')).toBeVisible();
      await expect(page.locator('.stage-empty .below')).toBeHidden();
    } else await expect(page.locator('.stage-empty')).toHaveText('Nothing in this stage yet.Earlier stages are in Stages.');
    await expect(cards(page)).toHaveCount(0);

    await jot(page, 'Made-up: shoot sticker');
    await expect(cards(page)).toHaveText([/shoot sticker/]);
    await expect(page.locator('.stage-empty')).toHaveCount(0);

    // An older stage pressed, then something added: it lands in Shoot, and the view goes there.
    await showColumn(page, mac);
    await page.locator('.stage-col [data-stage-pick="0"]').click();
    await expect(page.locator('.stage-head b')).toHaveText('Idea');
    await expect(cards(page)).toHaveText([/idea sticker/]);
    await jot(page, 'Made-up: added while Idea was shown');
    await expect(page.locator('.stage-head b')).toHaveText('Shoot');
    await expect(cards(page)).toHaveCount(2);

    // All stages, then leave and come back: the current stage again.
    await page.locator('.stage-head [data-stage-pick=""]').click();
    await expect(page.locator('.stage-head')).toHaveCount(0);
    await expect(cards(page)).toHaveCount(3);
    await leaveAndReopen(page);
    await expect(page.locator('.stage-head b')).toHaveText('Shoot');
    await expect(cards(page)).toHaveCount(2);
    // An older stage, then leave and come back: the current stage again.
    await showColumn(page, mac);
    await page.locator('.stage-col [data-stage-pick="0"]').click();
    await expect(page.locator('.stage-head b')).toHaveText('Idea');
    await leaveAndReopen(page);
    await expect(page.locator('.stage-head b')).toHaveText('Shoot');
    expect(problems).toEqual([]);
  });
}

// Long names (one word, four words, one very long word) wrap inside the head and never run under All stages.
for (const where of ['/', '/?phone']) {
  const mac = where === '/';
  for (const name of ['Shoot', 'Edit the final selects', 'Supercalifragilisticexpialidociousproduc']) {
    test(`${mac ? 'Mac' : 'Phone'}: the stage head never overlaps with "${name.slice(0, 22)}"`, async ({ page }, info) => {
      test.skip(mac && info.project.name !== 'desktop-chrome', 'the Mac column needs a wide window');
      if (mac) await page.setViewportSize({ width: 1300, height: 860 });
      await page.goto(where);
      await newProject(page, 'Made-up long');
      await startStage(page, mac, name);
      if (!mac) await page.locator('.nb-tab[data-nb="wall"]').click();
      const views = mac ? ['wall', 'notebook'] : ['wall'];
      for (const view of views) {
        if (mac) await page.locator(`.nb-tab[data-nb="${view}"]`).click();
        const head = page.locator('.stage-head');
        await expect(head.locator('b')).toHaveText(name);
        const nameBox = await head.locator('.shelf-head-name').boundingBox();
        const clear = await head.locator('.shelf-head-clear').boundingBox();
        const headBox = await head.boundingBox();
        const apart = nameBox.x + nameBox.width <= clear.x + 1 || nameBox.y + nameBox.height <= clear.y + 1;
        expect(apart, `${view}: the name runs under All stages`).toBe(true);
        expect(clear.x + clear.width).toBeLessThanOrEqual(headBox.x + headBox.width + 1);
        const spill = await head.locator('b').evaluate((b) => b.scrollWidth - b.clientWidth);
        expect(spill).toBeLessThanOrEqual(1);
      }
    });
  }
}

test('Mac: the Stages heading is bigger and in ink', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'the Mac column');
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto('/');
  await newProject(page, 'Made-up heading');
  const size = await page.locator('.stage-col > h3.sh').evaluate((h) => parseFloat(getComputedStyle(h).fontSize));
  expect(size).toBeGreaterThanOrEqual(15);
});
