// PROJECTS (handoff item 8A; the 01 and 02 mockups): a project card on the main wall, its own wall inside, made from
// Move, from Options or by holding one card over another. Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

const card = (page, words) => page.locator('#view-wall .card', { hasText: words });
const projectCard = (page) => page.locator('#view-wall .project-card');

// Opens a note, presses Move and picks one of its project buttons.
async function moveInto(page, words, into) {
  await card(page, words).locator('.card-open').click();
  await page.locator('.sheet .acts [data-act="move"]').click();
  await page.locator(`.sheet [data-into${into === undefined ? '' : `="${into}"`}]`).first().click();
  await page.locator('.sheet [data-act="close"]').first().click();
}

test('Start a project from a note; typing inside adds to it; the main wall shows one card for it', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await moveInto(page, 'What if the hub had a lounge', 'new');
  await expect(card(page, 'Renew studio insurance')).toHaveCount(1);
  await expect(page.locator('#view-wall .card:not(.project-card)', { hasText: 'What if the hub had a lounge' })).toHaveCount(0); // it left the main wall
  await expect(projectCard(page).locator('.card-title')).toHaveText('What if the hub had a lounge where old ideas sit until they are ready');
  await expect(projectCard(page).locator('.project-foot > span').first()).toHaveText('1 sticker');
  await projectCard(page).locator('.card-open').click();
  await expect(page.locator('#project-head')).toBeVisible();
  await expect(page.locator('#project-head .project-name b')).toHaveText(/^What if the hub/);
  await expect(page.locator('#capture-text')).toHaveAttribute('placeholder', 'Add to this project');
  await page.locator('#capture-text').fill('Made-up: a sofa for old ideas');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  await expect(page.locator('#toast')).toContainText('Kept, in What if the hub');
  await expect(page.locator('#view-wall .card')).toHaveCount(2);
  await expect(page.locator('#view-wall .card-group .sh').first()).toHaveText('2 stickers');
  await page.reload();
  await expect(projectCard(page).locator('.project-foot > span').first()).toHaveText('2 stickers'); // kept, and back on the main wall
  await expect(card(page, 'a sofa for old ideas')).toHaveCount(0);
  await projectCard(page).locator('.card-open').click();
  await page.locator('[data-proj="back"]').click();
  await expect(page.locator('#project-head')).toBeHidden();
  await expect(page.locator('#capture-text')).toHaveAttribute('placeholder', '');
  expect(problems).toEqual([]);
});

test('Move puts a note in a project and back on the main wall; search finds notes inside', async ({ page }) => {
  await page.goto('/');
  await moveInto(page, 'What if the hub had a lounge', 'new');
  await moveInto(page, 'Renew studio insurance'); // the first project in the list
  await expect(projectCard(page).locator('.project-foot > span').first()).toHaveText('2 stickers');
  await page.locator('#search-btn').click();
  await page.locator('#find-text').fill('insurance');
  await expect(card(page, 'Renew studio insurance')).toHaveCount(1); // a search looks inside projects too
  await page.locator('#search-btn').click();
  await projectCard(page).locator('.card-open').click();
  await moveInto(page, 'Renew studio insurance', '');
  await expect(page.locator('#toast')).toContainText('Back on the main wall.');
  await page.locator('[data-proj="back"]').click();
  await expect(card(page, 'Renew studio insurance')).toHaveCount(1);
  await expect(projectCard(page).locator('.project-foot > span').first()).toHaveText('1 sticker');
});

test('New project in Options asks only for a name and puts its card at the top', async ({ page }) => {
  await page.goto('/');
  await page.locator('#settings-btn').click();
  await page.locator('.sheet [data-act="new-project"]').click();
  await expect(page.locator('.ask-title')).toHaveText('New project');
  await page.keyboard.type('Made-up zine');
  await page.keyboard.press('Enter');
  await expect(page.locator('#toast')).toContainText('Made a project: Made-up zine.');
  await expect(page.locator('#view-wall .card-group[aria-label="Loose"] .card').first()).toHaveAttribute('data-project', 'true');
  await expect(projectCard(page).locator('.project-foot > span').first()).toHaveText('0 stickers');
  await projectCard(page).locator('.card-open').click();
  await expect(page.locator('#view-wall .wall-empty')).toContainText('Nothing in this project yet.');
});

test('Settings: name, description and wall colour; putting the stickers back asks first and loses nothing', async ({ page }) => {
  await page.goto('/');
  await moveInto(page, 'What if the hub had a lounge', 'new');
  await projectCard(page).locator('.card-open').click();
  await page.locator('[data-proj="settings"]').click();
  await page.locator('#set-name').fill('Made-up lounge');
  await page.locator('#set-words').fill('Made-up: where ideas wait');
  await page.locator('[data-wall="butter"]').click();
  await expect(page.locator('[data-wall="butter"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-wall="mint"]')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('[data-set="save"]').click();
  await expect(page.locator('#project-head .project-name b')).toHaveText('Made-up lounge');
  await expect(page.locator('#view-wall')).toHaveCSS('background-color', 'rgb(251, 243, 208)');
  await page.locator('[data-proj="settings"]').click();
  await page.locator('[data-set="no"]').click(); // Not now changes nothing
  await page.locator('[data-proj="back"]').click();
  await expect(projectCard(page).locator('.card-body')).toHaveText('Made-up: where ideas wait');
  await projectCard(page).locator('.card-open').click();
  await page.locator('[data-proj="settings"]').click();
  await page.locator('[data-set="scatter"]').click();
  await expect(page.locator('.ask-title')).toHaveText('Put its stickers back on the main wall?');
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('#project-head')).toBeHidden();
  await expect(projectCard(page)).toHaveCount(0);
  await expect(card(page, 'What if the hub had a lounge')).toHaveCount(1);
});

test('hold a card over another to make a project; a quick drop only reorders; Undo puts them back', async ({ page }, info) => {
  test.skip(info.project.name === 'iphone', 'the mouse is the Mac; the held touch is covered by drag.spec');
  await page.goto('/');
  // Two cards near the top, so the wall never scrolls under the pointer.
  const held = page.locator('#view-wall .card:not(.project-card)', { hasText: 'gaffer tape' });
  const under = page.locator('#view-wall .card:not(.project-card)', { hasText: 'Call with Nadia' });
  const grab = async () => {
    const from = await held.boundingBox();
    await page.mouse.move(from.x + 30, from.y + 10);
    await page.mouse.down();
    await page.mouse.move(from.x + 36, from.y + 16);
  };
  const middle = async () => { const b = await under.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  await grab();
  let [x, y] = await middle();
  await page.mouse.move(x, y, { steps: 6 });
  await page.mouse.up(); // let go at once: no signal, no project
  await expect(projectCard(page)).toHaveCount(0);
  await grab();
  [x, y] = await middle();
  await page.mouse.move(x, y, { steps: 6 });
  await expect(under.locator('.bunch-label')).toHaveText('Make a project');
  await page.mouse.move(x - 260, y, { steps: 4 }); // moving away takes the signal off
  await expect(page.locator('.bunch-label')).toHaveCount(0);
  await page.waitForTimeout(400); // the cards finish making room before the middle is measured again
  [x, y] = await middle();
  await page.mouse.move(x, y, { steps: 4 });
  await expect(under.locator('.bunch-label')).toHaveText('Make a project');
  await page.mouse.up();
  await expect(projectCard(page).locator('.project-foot > span').first()).toHaveText('2 stickers');
  await expect(page.locator('#toast')).toContainText('Made a project: Call with Nadia re: spring campaign.');
  await expect(held).toHaveCount(0);
  await page.locator('#toast .toast-act', { hasText: 'Undo' }).click();
  await expect(projectCard(page)).toHaveCount(0);
  await expect(held).toHaveCount(1);
  await expect(under).toHaveCount(1);
});

test('on the phone the project head takes the top bar', async ({ page }) => {
  await page.goto('/?phone');
  for (const words of ['Made-up summoning sickness', 'Made-up lands as dots']) {
    await page.locator('#capture-text').fill(words);
    await page.locator('#capture .capture-go').click();
    await page.locator('.ask [data-ask="no"]').click();
  }
  await moveInto(page, 'Made-up summoning sickness', 'new');
  await projectCard(page).locator('.card-open').click();
  await expect(page.locator('.win-bar #project-head')).toBeVisible();
  await expect(page.locator('.win-bar .tabs')).toBeHidden();
  await page.locator('[data-proj="back"]').click();
  await expect(page.locator('.win-bar .tabs')).toBeVisible();
});
