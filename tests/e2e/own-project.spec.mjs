// A PAGE IS JUST WRITING; MAKE THIS A PROJECT (handoff 22, Starky, 2026-12-20: "should we simplify what pages are and
// then that way it makes the project feel like the more obvious, robust option?"). A page with no updates shows no
// log; the Update ring starts one. More > Project makes a note its own project, pinned first inside it, with Undo; from
// inside a project the old one keeps a row that opens the new one. Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot, jotTitled, press, showMore, started } from './_helpers.mjs';

const card = (page, words) => page.locator('#view-wall .card:not(.folder)', { hasText: words });
const folders = (page) => page.locator('#view-wall .folder:not(.folder-new)');

for (const where of ['/', '/?phone']) {
  const look = where === '/' ? 'Mac' : 'Phone';

  test(`${look}: a new page shows no log until Update starts one; then it stays`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await started(page);
    await jotTitled(page, 'Made-up bare page', 'Just some writing here', { asPage: true });
    await card(page, 'Made-up bare page').locator('.card-open').click();
    const sheet = page.locator('.sheet');
    await expect(sheet.locator('.page-cols.no-log')).toHaveCount(1);
    await expect(sheet.locator('.page-tabs')).toHaveCount(0);
    await expect(page.locator('.page-log, .log-add')).toHaveCount(0);
    await expect(sheet.locator('.acts [data-act]')).toHaveCount(6); // Pin, Attach, Update, Move, Share, More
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
    await expect(sheet.locator('.page-cols.no-log')).toHaveCount(0);
    await expect(sheet.locator('.page-log')).toHaveCount(1);
    if (look === 'Phone') await expect(sheet.locator('.page-tabs [data-page-tab="log"]')).toHaveText('Log · 1');
    // Update stays (Starky, 2026-12-21) and opens the log with the cursor in its bar.
    if (look === 'Phone') await sheet.locator('[data-page-tab="words"]').click();
    await sheet.locator('.acts [data-act="update"]').click();
    await expect(page.locator('#log-words')).toBeFocused();
    if (look === 'Phone') await expect(sheet.locator('[data-page-tab="log"]')).toHaveAttribute('aria-pressed', 'true');
    expect(problems).toEqual([]);
  });

  test(`${look}: More > Project makes a page on the main wall its own project, pinned first; Undo puts it back`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await started(page);
    const before = await folders(page).count();
    await jot(page, 'Directing myself\nan overview, step by step', { asPage: true });
    await card(page, 'Directing myself').locator('.card-open').click();
    await showMore(page);
    await expect(page.locator('.sheet .act:has([data-act="project"]) .sh')).toHaveText('Project');
    await page.locator('.sheet [data-act="project"]').click();
    // It asks first (Starky, 2026-12-21); Not now changes nothing.
    await expect(page.locator('.ask-title')).toHaveText('Name the new project');
    await page.locator('.ask [data-ask="no"]').click();
    await expect(page.locator('#project-head')).toBeHidden();
    await expect(page.locator('.sheet')).toHaveCount(1);
    await showMore(page);
    await page.locator('.sheet [data-act="project"]').click();
    const box = page.locator('.ask #ask-text');
    await expect(box).toBeFocused();
    await expect(box).toHaveValue('');
    await page.locator('.ask [data-ask="yes"]').click(); // no name yet: it keeps asking
    await page.keyboard.press('Enter');
    await expect(box).toBeFocused();
    await box.fill('Made-up lounge');
    await page.keyboard.press('Enter');
    await expect(page.locator('.sheet')).toHaveCount(0);
    await expect(page.locator('#project-head .project-name b')).toHaveText('Made-up lounge'); // it opened the new project
    await expect(page.locator('#toast')).toContainText('Now its own project: Made-up lounge.');
    await expect(page.locator('#view-wall .card', { hasText: 'Directing myself' }).locator('.card-pin')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('.nb-tab[data-nb="notebook"]').click();
    const index = page.locator('.nb-index');
    await expect(index.locator('h3').first()).toHaveText('Pinned');
    await expect(index.locator('.nb-page').first()).toContainText('Directing myself');
    await page.locator('.nb-tab[data-nb="wall"]').click();
    // The page's log says so, from today: it had none before (Starky, 2026-12-21).
    await expect(page.locator('#view-wall .card', { hasText: 'Directing myself' }).locator('.card-foot > span').first()).toHaveText('Page · 1 update');
    await page.locator('#toast .toast-act', { hasText: 'Undo' }).click();
    await expect(page.locator('#toast')).toContainText('Put back as it was.');
    await expect(page.locator('#project-head')).toBeHidden();
    await expect(folders(page)).toHaveCount(before);
    await expect(card(page, 'Directing myself')).toHaveCount(1);
    await expect(card(page, 'Directing myself').locator('.card-pin')).toHaveAttribute('aria-pressed', 'false');
    expect(problems).toEqual([]);
  });
}

test('from inside a project: the page leaves for its own project, and the row left behind opens it', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await started(page);
  await page.locator('#view-wall [data-new-project]').click();
  await page.keyboard.type('Made-up portfolio');
  await page.keyboard.press('Enter');
  await expect(page.locator('#project-head .project-name b')).toHaveText('Made-up portfolio');
  await jot(page, 'Creative directing\nsteps one to five', { asPage: true });
  await jot(page, 'Made-up: a loose line');
  await card(page, 'Creative directing').locator('.card-open').click();
  await press(page, 'project');
  await expect(page.locator('.ask-words')).toContainText('Its project keeps a row that opens the new one.');
  await page.locator('.ask .ask-name', { hasText: 'Creative directing' }).click(); // its own title, one press away
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('#project-head .project-name b')).toHaveText('Creative directing');
  await expect(page.locator('#view-wall .card')).toHaveCount(1);
  await page.locator('[data-proj="back"]').click();
  await expect(folders(page)).toHaveCount(2);
  await folders(page).filter({ hasText: 'Made-up portfolio' }).locator('.card-open').click();
  const row = card(page, 'Creative directing · now its own project');
  await expect(row).toHaveCount(1);
  await expect(card(page, 'a loose line')).toHaveCount(1); // nothing else changed
  await page.locator('.nb-tab[data-nb="notebook"]').click();
  await expect(page.locator('.nb-link')).toHaveText(/Creative directing · now its own project\s*Open/);
  await page.locator('.nb-link').click();
  await expect(page.locator('#project-head .project-name b')).toHaveText('Creative directing');
  await page.locator('[data-proj="back"]').click();
  await folders(page).filter({ hasText: 'Made-up portfolio' }).locator('.card-open').click();
  await page.locator('.nb-tab[data-nb="wall"]').click();
  await card(page, 'now its own project').locator('.card-open').click();
  await expect(page.locator('#project-head .project-name b')).toHaveText('Creative directing');
  await expect(page.locator('.sheet')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('Move > Start a project from this does the same, and Undo takes a page back into the project it came from', async ({ page }) => {
  await page.goto('/');
  await started(page);
  await page.locator('#view-wall [data-new-project]').click();
  await page.keyboard.type('Made-up zine');
  await page.keyboard.press('Enter');
  await jot(page, 'Cover ideas\nthree made-up covers', { asPage: true });
  await card(page, 'Cover ideas').locator('.card-open').click();
  await page.locator('.sheet .acts [data-act="move"]').click();
  await page.locator('.sheet [data-into="new"]').click();
  await page.locator('.ask .ask-name').click();
  await page.locator('.ask [data-ask="yes"]').click(); // Move's button asks the same
  await expect(page.locator('#project-head .project-name b')).toHaveText('Cover ideas');
  await page.locator('#toast .toast-act', { hasText: 'Undo' }).click();
  await expect(page.locator('#project-head .project-name b')).toHaveText('Made-up zine'); // back where it came from
  await expect(page.locator('#view-wall .card')).toHaveCount(1);
  await expect(card(page, 'now its own project')).toHaveCount(0);
  await expect(card(page, 'Cover ideas').locator('.card-foot > span').first()).not.toContainText('update'); // the line went with Undo
  await page.locator('[data-proj="back"]').click();
  await expect(folders(page)).toHaveCount(1);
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
