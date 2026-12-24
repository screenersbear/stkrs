// A PAGE IS JUST WRITING; MAKE THIS A PROJECT (handoff 22, Starky, 2026-12-20: "should we simplify what pages are and
// then that way it makes the project feel like the more obvious, robust option?"). A page with no updates shows no
// log; the Update ring starts one. The Project ring makes a note its own project, with Undo; the note stays where it was,
// the project starts with "Where it started" and the note says "Became a project" (handoff 26). Made-up notes only.
import { test, expect } from '@playwright/test';
import { addStage, watch, jot, jotTitled, press, started, skipStages } from './_helpers.mjs';

const card = (page, words) => page.locator('#view-wall .card:not(.folder)', { hasText: words });
const folders = (page) => page.locator('#view-wall .folder:not(.folder-new)');

for (const where of ['/', '/?phone']) {
  const look = where === '/' ? 'Mac' : 'Phone';

  test(`${look}: a new page has its Log from the start, and Update puts the cursor in it`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await started(page);
    await jotTitled(page, 'Made-up bare page', 'Just some writing here', { asPage: true });
    await card(page, 'Made-up bare page').locator('.card-open').click();
    const sheet = page.locator('.sheet');
    // Always there (Starky, 2026-12-24): a tab on the phone, beside the writing on the Mac.
    if (look === 'Phone') await expect(sheet.locator('.page-tabs .nb-tab')).toHaveText(['Writing', 'Log']);
    await expect(sheet.locator('.page-log')).toHaveCount(1);
    await expect(sheet.locator('.acts [data-act]')).toHaveCount(6); // Pin, Attach, Update, Project, Share, More
    await expect(sheet.locator('.act:has([data-act="update"]) .sh')).toHaveText('Update');
    await sheet.locator('[data-act="update"]').click();
    await expect(page.locator('#log-words')).toBeVisible();
    await expect(page.locator('#log-words')).toBeFocused();
    await page.locator('#log-words').fill('Made-up: first update');
    await page.keyboard.press('Enter');
    await expect(sheet.locator('.log-entry')).toHaveCount(1);
    await sheet.locator('[data-act="close"]').first().click();
    await expect(card(page, 'Made-up bare page').locator('.card-foot > span').first()).toHaveText('Page · 1 update');
    await page.reload();
    await card(page, 'Made-up bare page').locator('.card-open').click();
    await expect(sheet.locator('.page-log')).toHaveCount(1);
    if (look === 'Phone') await expect(sheet.locator('.page-tabs [data-page-tab="log"]')).toHaveText('Log · 1');
    // Update stays (Starky, 2026-12-21) and opens the log with the cursor in its bar.
    if (look === 'Phone') await sheet.locator('[data-page-tab="words"]').click();
    await sheet.locator('.acts [data-act="update"]').click();
    await expect(page.locator('#log-words')).toBeFocused();
    if (look === 'Phone') await expect(sheet.locator('[data-page-tab="log"]')).toHaveAttribute('aria-pressed', 'true');
    expect(problems).toEqual([]);
  });

  test(`${look}: the Project ring (where Move was) makes a project from a page on the main wall; the page stays, the two link each other`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await started(page);
    const before = await folders(page).count();
    await jot(page, 'Directing myself\nan overview, step by step', { asPage: true });
    await card(page, 'Directing myself').locator('.card-open').click();
    await expect(page.locator('.sheet .acts:not(.more-row) .act:has([data-act="project"]) .sh')).toHaveText('Project'); // in the row (handoff 23)
    await page.locator('.sheet [data-act="project"]').click();
    // It asks first (Starky, 2026-12-21); Not now changes nothing.
    await expect(page.locator('.ask-title')).toHaveText('Name the new project');
    await page.locator('.ask [data-ask="no"]').click();
    await expect(page.locator('#project-head')).toBeHidden();
    await expect(page.locator('.sheet')).toHaveCount(1);
    await page.locator('.sheet [data-act="project"]').click();
    const box = page.locator('.ask #ask-text');
    await expect(box).toBeFocused();
    await expect(box).toHaveValue('');
    await page.locator('.ask [data-ask="yes"]').click(); // no name yet: it keeps asking
    await page.keyboard.press('Enter');
    await expect(box).toBeFocused();
    await box.fill('Made-up lounge');
    await page.keyboard.press('Enter');
    // Then its stages (item 29). Cancel: no project after all, back in the note; again, and Skip.
    await page.locator('.name-stages [data-ns="cancel"]').click();
    await expect(page.locator('#project-head')).toBeHidden();
    await expect(page.locator('.sheet')).toHaveCount(1); // the old one has closed
    await expect(page.locator('.sheet .became-project')).toHaveCount(0);
    await page.locator('.sheet [data-act="project"]').click();
    await box.fill('Made-up lounge');
    await page.keyboard.press('Enter');
    await skipStages(page);
    await expect(page.locator('.sheet')).toHaveCount(0);
    await expect(page.locator('#project-head .project-name b')).toHaveText('Made-up lounge'); // it opened the new project
    await expect(page.locator('#toast')).toContainText('Now its own project: Made-up lounge.');
    // Handoff 26: the page stays on the main wall; the new project is empty but for one line back to it.
    const line = page.locator('#view-wall .started');
    await expect(line).toHaveText(/Where it started\s*Directing myself/);
    await expect(page.locator('#view-wall .card')).toHaveCount(0);
    await page.locator('.nb-tab[data-nb="notebook"]').click();
    await expect(page.locator('.nb-index > .started')).toHaveText(/Where it started\s*Directing myself/);
    await page.locator('.nb-tab[data-nb="wall"]').click();
    await line.click(); // opens the page where it lives
    const sheet = page.locator('.sheet').last();
    await expect(sheet.locator('.became-project')).toHaveText(/Became a project\s*Made-up lounge/);
    // The page's log says so, from today: it had none before (Starky, 2026-12-21).
    await expect(sheet.locator('.log-entry')).toHaveCount(1);
    await sheet.locator('[data-act="close"]').first().click();
    await page.locator('[data-proj="back"]').click();
    await expect(card(page, 'Directing myself')).toHaveCount(1);
    await expect(card(page, 'Directing myself').locator('.card-foot > span').first()).toHaveText('Page · 1 update · became a project');
    await card(page, 'Directing myself').locator('.card-open').click();
    await page.locator('.sheet .became-project[data-act="to-project"]').click(); // and the page opens the project
    await expect(page.locator('.sheet')).toHaveCount(0);
    await expect(page.locator('#project-head .project-name b')).toHaveText('Made-up lounge');
    await page.locator('[data-proj="back"]').click();
    await expect(folders(page)).toHaveCount(before + 1);
    expect(problems).toEqual([]);
  });
}

test('from inside a project with stages: the page stays in its project and stage; Undo takes the project away', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await started(page);
  await page.locator('#view-wall [data-new-project]').click();
  await page.keyboard.type('Made-up portfolio');
  await page.keyboard.press('Enter');
  await skipStages(page);
  await expect(page.locator('#project-head .project-name b')).toHaveText('Made-up portfolio');
  await addStage(page, 'Shoot');
  await jot(page, 'Creative directing\nsteps one to five', { asPage: true });
  await jot(page, 'Made-up: a loose line');
  await card(page, 'Creative directing').locator('.card-open').click();
  await press(page, 'project');
  await expect(page.locator('.ask-words')).toContainText('This page stays where it is');
  await page.locator('.ask .ask-name', { hasText: 'Creative directing' }).click(); // its own title, one press away
  await page.locator('.ask [data-ask="yes"]').click();
  await skipStages(page);
  await expect(page.locator('#project-head .project-name b')).toHaveText('Creative directing');
  await expect(page.locator('#view-wall .started')).toHaveText(/Where it started\s*Creative directing/);
  await page.locator('[data-proj="back"]').click();
  await expect(folders(page)).toHaveCount(2);
  await folders(page).filter({ hasText: 'Made-up portfolio' }).locator('.card-open').click();
  await expect(page.locator('#project-head .stage-line')).toContainText('Shoot'); // still on its stage
  await expect(card(page, 'Creative directing')).toHaveCount(1); // still here, no row beside it
  await expect(card(page, 'now its own project')).toHaveCount(0);
  await expect(card(page, 'a loose line')).toHaveCount(1); // nothing else changed
  await expect(card(page, 'Creative directing').locator('.card-foot')).toContainText('became a project');
  // Undo from the new project, made again: back in the portfolio, the project gone, the page as it was.
  await card(page, 'Creative directing').locator('.card-open').click();
  await press(page, 'project');
  await page.locator('#ask-text').fill('Made-up second try');
  await page.locator('.ask [data-ask="yes"]').click();
  await skipStages(page);
  await expect(page.locator('#project-head .project-name b')).toHaveText('Made-up second try');
  await page.locator('#toast .toast-act', { hasText: 'Undo' }).click();
  await expect(page.locator('#project-head .project-name b')).toHaveText('Made-up portfolio'); // back where the page is
  await expect(card(page, 'Creative directing').locator('.card-foot')).toContainText('became a project'); // the first project still stands
  await page.locator('[data-proj="back"]').click();
  await expect(folders(page)).toHaveCount(2);
  expect(problems).toEqual([]);
});

test('Undo on the main wall: the project goes, and the page loses its line and its log', async ({ page }) => {
  await page.goto('/');
  await started(page);
  const before = await folders(page).count();
  await jot(page, 'Cover ideas\nthree made-up covers', { asPage: true });
  await card(page, 'Cover ideas').locator('.card-open').click();
  await press(page, 'project');
  await page.locator('.ask .ask-name').click(); // it asks for the name: the note's own title
  await page.locator('.ask [data-ask="yes"]').click();
  await skipStages(page);
  await expect(page.locator('#project-head .project-name b')).toHaveText('Cover ideas');
  await page.locator('#toast .toast-act', { hasText: 'Undo' }).click();
  await expect(page.locator('#toast')).toContainText('Put back as it was.');
  await expect(page.locator('#project-head')).toBeHidden();
  await expect(folders(page)).toHaveCount(before);
  await expect(card(page, 'Cover ideas').locator('.card-foot > span').first()).not.toContainText('update'); // the line went with Undo
  await expect(card(page, 'Cover ideas').locator('.card-foot')).not.toContainText('became a project');
});

test('a long title to use as the name stays on one line, and goes in whole', async ({ page }) => {
  const long = 'A made-up title that is far too long to fit on one line of the popup on any phone';
  await page.goto('/?phone');
  await started(page);
  await jotTitled(page, long, 'words');
  await card(page, long).locator('.card-open').click();
  await press(page, 'project');
  const name = page.locator('.ask .ask-name');
  const [chip, box] = [await name.boundingBox(), await page.locator('.ask').boundingBox()];
  expect(chip.height).toBeLessThanOrEqual(48);
  expect(chip.x + chip.width).toBeLessThanOrEqual(box.x + box.width);
  await name.click();
  await expect(page.locator('.ask #ask-text')).toHaveValue(long);
});
