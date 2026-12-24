// PROJECTS (handoff item 8A; the 01 and 02 mockups; folders since item 9A): a folder in the Projects row on the main
// wall, its own wall inside, made from the Project ring or the New project folder; Move puts a note in one. Nothing is dragged. Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot, openMove, ownProjectWithNote, skipStages } from './_helpers.mjs';

const card = (page, words) => page.locator('#view-wall .card', { hasText: words });
const projectCard = (page) => page.locator('#view-wall .folder:not(.folder-new)');

// Opens a note and puts it in a project: Move's project buttons (no into: the first one), or 'new': the Project ring.
async function moveInto(page, words, into) {
  await card(page, words).locator('.card-open').click();
  if (into === 'new') { // the Project ring (handoff 23), then Move into it (the note stays put since handoff 26)
    await ownProjectWithNote(page);
  } else {
    await openMove(page);
    await page.locator(into === undefined ? '.sheet .pick[data-into]' : `.sheet [data-into="${into}"]`).first().click();
  }
  // A new project opens by itself (handoff 22): back to the main wall from it; otherwise close the note.
  await page.locator(into === 'new' ? '[data-proj="back"]' : '.sheet [data-act="close"]').first().click();
}

// Handoff 23 (Starky, 2026-12-21: "move the 'move' button into the settings button and make 'project' where move was").
test('Project sits where Move was; Move is inside More and has no Start a project button', async ({ page }) => {
  await page.goto('/');
  await card(page, 'What if the hub had a lounge').locator('.card-open').click();
  const row = page.locator('.sheet .acts [data-act]');
  await expect(row).toHaveCount(5);
  expect(await row.evaluateAll((els) => els.map((e) => e.dataset.act))).toEqual(['pin', 'attach', 'project', 'share', 'more']);
  await openMove(page);
  await expect(page.locator('.sheet .move-panel')).toBeVisible();
  await expect(page.locator('.sheet [data-into="new"]')).toHaveCount(0);
  await expect(page.locator('.sheet .move-panel')).not.toContainText('Start a project');
});

test('Start a project from a note; typing inside adds to it; the main wall shows one folder for it', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await moveInto(page, 'What if the hub had a lounge', 'new');
  await expect(card(page, 'Renew studio insurance')).toHaveCount(1);
  await expect(page.locator('#view-wall .card:not(.folder)', { hasText: 'What if the hub had a lounge' })).toHaveCount(0); // it left the main wall
  await expect(projectCard(page).locator('.folder-name')).toHaveText('What if the hub had a lounge where old ideas sit until they are ready');
  await expect(projectCard(page).locator('.folder-foot > span').first()).toHaveText('1 sticker');
  await projectCard(page).locator('.card-open').click();
  await expect(page.locator('#project-head')).toBeVisible();
  await expect(page.locator('#project-head .project-name b')).toHaveText(/^What if the hub/);
  await expect(page.locator('#jot-title')).toHaveAttribute('placeholder', 'Add to this project');
  await jot(page, 'Made-up: a sofa for old ideas');
  await expect(page.locator('#toast')).toContainText('Kept, in What if the hub');
  await expect(page.locator('#view-wall .card')).toHaveCount(2);
  await expect(page.locator('#view-wall .stage-head .sh')).toHaveText('2 stickers in this stage');
  await page.waitForResponse((r) => r.url().includes('/api/version')); // reload between two looks at the engine, never through one
  await page.reload();
  await expect(projectCard(page).locator('.folder-foot > span').first()).toHaveText('2 stickers'); // kept, and back on the main wall
  await expect(card(page, 'a sofa for old ideas')).toHaveCount(0);
  await projectCard(page).locator('.card-open').click();
  await page.locator('[data-proj="back"]').click();
  await expect(page.locator('#project-head')).toBeHidden();
  await expect(page.locator('#jot-title')).toHaveAttribute('placeholder', 'What’s loose?'); // back to the main wall's words
  expect(problems).toEqual([]);
});

test('Move puts a note in a project and back on the main wall; search finds notes inside', async ({ page }) => {
  await page.goto('/');
  await moveInto(page, 'What if the hub had a lounge', 'new');
  await moveInto(page, 'Renew studio insurance'); // the first project in the list
  await expect(projectCard(page).locator('.folder-foot > span').first()).toHaveText('2 stickers');
  await page.locator('#search-btn').click();
  await page.locator('#find-text').fill('insurance');
  await expect(card(page, 'Renew studio insurance')).toHaveCount(1); // a search looks inside projects too
  await page.locator('#search-btn').click();
  await projectCard(page).locator('.card-open').click();
  await moveInto(page, 'Renew studio insurance', '');
  await expect(page.locator('#toast')).toContainText('Back on the main wall.');
  await page.locator('[data-proj="back"]').click();
  await expect(card(page, 'Renew studio insurance')).toHaveCount(1);
  await expect(projectCard(page).locator('.folder-foot > span').first()).toHaveText('1 sticker');
});

test('the New project folder ends the row, asks only for a name and opens the empty project', async ({ page }) => {
  await page.goto('/');
  const folders = page.locator('#view-wall .project-row .folders > *');
  await expect(folders).toHaveCount(1); // no projects yet: New project is there on its own
  await page.locator('#view-wall [data-new-project]').click();
  await expect(page.locator('.ask-title')).toHaveText('New project');
  await page.keyboard.type('Made-up zine');
  await page.keyboard.press('Enter');
  await skipStages(page);
  await expect(page.locator('#project-head .project-name b')).toHaveText('Made-up zine');
  await expect(page.locator('#view-wall .stage-head')).toHaveText('Nothing in this stage yet');
  await expect(page.locator('#view-wall .wall-empty')).toContainText('Type above to add to it');
  await page.locator('[data-proj="back"]').click();
  await expect(projectCard(page).locator('.folder-foot > span').first()).toHaveText('0 stickers');
  await expect(folders.last()).toHaveClass(/folder-new/); // it always ends the row
  await page.locator('#settings-btn').click();
  await expect(page.locator('.sheet [data-act="new-project"]')).toHaveCount(0); // no longer in Options
});

test('Settings: name, description and wall color; Delete project asks first and can keep every sticker', async ({ page }) => {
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
  await expect(projectCard(page).locator('.folder-words')).toHaveText('Made-up: where ideas wait');
  await projectCard(page).locator('.card-open').click();
  await page.locator('[data-proj="settings"]').click();
  await page.locator('[data-set="delete"]').click();
  await expect(page.locator('.ask-title')).toHaveText('Delete Made-up lounge?');
  await page.locator('.ask [data-ask="no"]').click(); // Not now: nothing goes
  await expect(page.locator('#project-head')).toBeVisible();
  await page.locator('[data-proj="settings"]').click();
  await page.locator('[data-set="delete"]').click();
  await page.locator('.ask [data-ask-pick="keep"]').click();
  await expect(page.locator('#project-head')).toBeHidden();
  await expect(projectCard(page)).toHaveCount(0);
  await expect(card(page, 'What if the hub had a lounge')).toHaveCount(1);
});

test('Delete project can throw its stickers away too, after asking a second time', async ({ page }) => {
  await page.goto('/');
  await jot(page, 'Made-up throwaway sticker');
  await moveInto(page, 'Made-up throwaway sticker', 'new');
  await projectCard(page).locator('.card-open').click();
  await page.locator('[data-proj="settings"]').click();
  await page.locator('[data-set="delete"]').click();
  await page.locator('.ask [data-ask-pick="all"]').click();
  await expect(page.locator('.ask-title')).toHaveText('Delete its sticker too?');
  await page.locator('.ask [data-ask="no"]').click(); // the second Not now keeps everything
  await expect(page.locator('#project-head')).toBeVisible();
  await page.locator('[data-proj="settings"]').click();
  await page.locator('[data-set="delete"]').click();
  await page.locator('.ask [data-ask-pick="all"]').click();
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('#project-head')).toBeHidden();
  await expect(projectCard(page)).toHaveCount(0);
  await expect(card(page, 'Made-up throwaway sticker')).toHaveCount(0);
});

test('pressing the project name in its head renames it', async ({ page }) => {
  await page.goto('/');
  await moveInto(page, 'What if the hub had a lounge', 'new');
  await projectCard(page).locator('.card-open').click();
  await page.locator('#project-head .project-name').click();
  await expect(page.locator('.ask-title')).toHaveText('Rename project');
  await page.locator('#ask-text').fill('Made-up new name');
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('#project-head .project-name b')).toHaveText('Made-up new name');
  await expect(page.locator('#toast')).toContainText('Renamed Made-up new name.');
});

test('on the phone the project head takes the top bar', async ({ page }) => {
  await page.goto('/?phone');
  for (const words of ['Made-up summoning sickness', 'Made-up lands as dots']) {
    await jot(page, words);
  }
  await moveInto(page, 'Made-up summoning sickness', 'new');
  await projectCard(page).locator('.card-open').click();
  await expect(page.locator('.win-bar #project-head')).toBeVisible();
  await expect(page.locator('.win-bar .tabs')).toBeHidden();
  await page.locator('[data-proj="back"]').click();
  await expect(page.locator('.win-bar .tabs')).toBeVisible();
});

// Starky, 2026-12-08: "let's leave the dragging altogether". A card held and moved over another stays where it was,
// nothing is bunched, and the wall keeps its order.
test('no card can be dragged: held over another and let go, nothing moves and no project is made', async ({ page }, info) => {
  const phone = info.project.name === 'iphone';
  await page.goto(phone ? '/?phone' : '/');
  if (phone) {
    for (const words of ['Made-up one', 'Made-up two']) {
      await jot(page, words);
    }
  }
  const cards = page.locator('#view-wall .card-group[aria-label="Loose"] .card');
  const order = () => cards.evaluateAll((all) => all.map((c) => c.dataset.id));
  await expect(cards.nth(1)).toBeVisible();
  await page.waitForTimeout(400); // the wall settles (its type fitted, the toast gone) before anything is measured
  const before = await order();
  const from = await cards.nth(0).boundingBox();
  const to = await cards.nth(1).boundingBox();
  await page.mouse.move(from.x + 30, from.y + 10);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
  await page.waitForTimeout(900); // longer than the old bunching pause
  expect(await cards.nth(1).boundingBox()).toEqual(to);
  await expect(page.locator('.card-ghost, .bunch-label, .bunch-on, .card-held')).toHaveCount(0);
  await page.mouse.up();
  await expect(projectCard(page)).toHaveCount(0);
  expect(await order()).toEqual(before);
});
