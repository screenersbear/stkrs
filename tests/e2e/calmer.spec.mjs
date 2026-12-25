// With a lot in it, STKRS stays calm (2026-12-24): the four newest projects, older notes by month, the project's first note
// archived with it, a draft that says so, and a note kept while another shelf shows. Made-up notes.
import { test, expect } from '@playwright/test';
import { jot, jotTitled, noteUp, press, skipStages, started } from './_helpers.mjs';

const add = (page, notes) => page.evaluate(async (list) => {
  for (const scrap of list) await fetch('./api/save', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ scrap }) });
}, notes);
const note = (n, more) => ({ id: `20261001-10${String(Math.floor(n / 60)).padStart(2, '0')}${String(n % 60).padStart(2, '0')}-cc${String(n).padStart(2, '0')}`, made: '2026-10-05T12:00:00.000Z', changed: '2026-10-05T12:00:00.000Z', kind: 'note', text: `Made-up old ${n}`, shelf: 'Ideas', sortedBy: 'app', became: [], from: 'mac', ...more });
const card = (page, words) => page.locator('#view-wall .card', { hasText: words });

for (const [look, where] of [['Mac', '/'], ['Phone', '/?phone']]) {
  test(`${look}: the four newest projects, then all of them; Earlier folds by month`, async ({ page }) => {
    test.skip(look === 'Phone', 'the phone keeps its notes in the browser, not the engine');
    await page.goto(where);
    await started(page);
    await add(page, [...Array.from({ length: 6 }, (_, i) => note(70 + i, { kind: 'project', title: `Made-up project ${i}`, text: '', changed: `2026-12-0${i + 1}T12:00:00.000Z` })),
      ...Array.from({ length: 30 }, (_, i) => note(i, i % 2 ? {} : { made: '2026-09-05T12:00:00.000Z', changed: '2026-09-05T12:00:00.000Z' }))]);
    await page.reload();
    await started(page);
    const all = page.locator('[data-all-projects]');
    await expect(page.locator('.project-row .card.folder')).toHaveCount(4);
    await all.click();
    expect(await page.locator('.project-row .card.folder').count()).toBeGreaterThan(5);
    await expect(all).toHaveText('Show the newest four');
    const october = page.locator('.month[data-month="2026-10"]');
    await expect(october).toBeVisible();
    const was = await october.evaluate((el) => el.open);
    await october.locator('summary').click();
    expect(await october.evaluate((el) => el.open)).toBe(!was);
    await jot(page, 'Made-up new thought'); // drawn again: the month stays as he left it
    await expect(card(page, 'Made-up new thought')).toHaveCount(1);
    expect(await october.evaluate((el) => el.open)).toBe(!was);
  });

  test(`${look}: a draft at rest says so, and it goes once kept`, async ({ page }) => {
    await page.goto(where);
    await started(page);
    await page.locator('#capture').click();
    await page.keyboard.type('Half a thought');
    await page.locator('.jot-x').click();
    await expect(page.locator('#capture')).toHaveAttribute('data-draft', '');
    await page.locator('#capture').click();
    await page.locator('.jot-save').click();
    await expect(page.locator('#capture')).not.toHaveAttribute('data-draft', '');
  });

  test(`${look}: kept while another shelf shows: Show it brings it up, Move puts it elsewhere`, async ({ page }) => {
    await page.goto(where);
    await started(page);
    await page.locator('[data-filter="Clients & calls"]').first().click();
    await jotTitled(page, 'Made-up wonder', 'what if fog');
    await expect(card(page, 'Made-up wonder')).toHaveCount(0);
    await page.locator('#toast .toast-act', { hasText: 'Show it' }).click();
    await expect(card(page, 'Made-up wonder')).toHaveCount(1);
    await jotTitled(page, 'Made-up second', 'more fog');
    await page.locator('#toast .toast-act', { hasText: 'Move' }).click();
    await page.locator('.sheet [data-shelf="Writing"]').click();
    await expect(page.locator('.sheet')).toHaveCount(0);
    await expect(card(page, 'Made-up second')).toHaveAttribute('data-shelf', 'Writing');
  });
}

test('archiving a project offers its first note too, and Undo brings both back', async ({ page }) => {
  await page.goto('/');
  await started(page);
  await jot(page, 'Made-up breakwater idea');
  const loose = card(page, 'Made-up breakwater idea').and(page.locator(':not(.folder)'));
  await loose.locator('.card-open').click();
  await press(page, 'project');
  await page.locator('.ask #ask-text').fill('Made-up harbor');
  await page.locator('.ask [data-ask="yes"]').click();
  await skipStages(page);
  await page.locator('.project-head [data-act="settings"], .project-head [aria-label="Project settings"]').first().click();
  await page.locator('[data-set="archive"]').click();
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('.ask-title')).toHaveText('Archive the note it started from too?');
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('#toast')).toContainText('It shows in Routes.');
  await expect(loose).toHaveCount(0);
  await page.locator('#toast .toast-act', { hasText: 'Undo' }).click();
  await expect.poll(async () => (await (await page.request.get('/api/scraps')).json()).scraps.some((s) => s.archived && /breakwater|harbor/.test(s.title + s.text))).toBe(false);
  await page.locator('.tab[data-view="wall"]').click();
  await expect(loose).toHaveCount(1);
});

test('Command-N opens the box, and the page keys make a heading, a bullet and a checkbox', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'a real keyboard');
  await page.goto('/');
  await started(page);
  await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'n', metaKey: true, bubbles: true, cancelable: true })));
  await expect(page.locator('#capture')).toHaveClass(/open/);
  await expect(page.locator('#jot-title')).toBeFocused();
  await page.keyboard.press('Escape');
  await jotTitled(page, 'Made-up page', 'Look', { asPage: true });
  await card(page, 'Made-up page').locator('.card-open').click();
  await noteUp(page, '.sheet');
  await page.locator('.sheet #words').click();
  await page.keyboard.press('Control+Shift+KeyH');
  await expect.poll(() => page.locator('.sheet #words').evaluate((el) => el.value)).toBe('## Look');
  await page.keyboard.press('Control+Shift+KeyL');
  await expect.poll(() => page.locator('.sheet #words').evaluate((el) => el.value)).toBe('- [ ] Look');
  await page.keyboard.press('Control+Shift+Digit7');
  await expect.poll(() => page.locator('.sheet #words').evaluate((el) => el.value)).toBe('- Look');
});

test('a project with no name says what is missing', async ({ page }) => {
  await page.goto('/');
  await started(page);
  await page.locator('[data-new-project]').first().click();
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('.ask .field-error')).toHaveText('Type a name first.');
  await expect(page.locator('#ask-text')).toBeFocused();
});
