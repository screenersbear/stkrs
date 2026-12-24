// Every delete can be taken back (2026-12-24), and a popup never writes over what another device changed meanwhile.
import { test, expect } from '@playwright/test';
import { jot, makeProject, press, started } from './_helpers.mjs';

const card = (page, words) => page.locator('#view-wall .card', { hasText: words });
const scraps = (page) => page.evaluate(async () => (await (await fetch('./api/scraps')).json()).scraps);
const held = async (page, words) => { await card(page, words).first().click({ button: 'right' }); await page.locator('.hold-menu').waitFor(); };
// The same scrap, changed as another device would.
const elsewhere = (page, start, change) => page.evaluate(async ([words, more]) => {
  const all = (await (await fetch('./api/scraps')).json()).scraps;
  const scrap = all.find((s) => s.text.startsWith(words) || s.title === words);
  await fetch('./api/save', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ scrap: { ...scrap, ...more, changed: new Date().toISOString() } }) });
}, [start, change]);

test('a note thrown away comes back with Undo, or from the Bin', async ({ page }) => {
  await page.goto('/');
  await jot(page, 'Made-up: binned by mistake');
  for (const way of ['undo', 'bin']) {
    await card(page, 'binned by mistake').first().locator('.card-open').click();
    await press(page, 'bin');
    await page.locator('.sheet [data-act="bin"]').click();
    await expect(page.locator('#toast')).toContainText('In the Bin');
    await expect(card(page, 'binned by mistake')).toHaveCount(0);
    if (way === 'undo') await page.locator('#toast button', { hasText: 'Undo' }).click();
    else {
      await page.reload();
      await started(page);
      await expect(card(page, 'binned by mistake')).toHaveCount(0);
      await page.locator('#settings-btn').click();
      await page.locator('.sheet [data-act="open-bin"]').click();
      await page.locator('.sheet .review-row', { hasText: 'binned by mistake' }).locator('[data-bin-back]').click();
      await expect(page.locator('.sheet')).toContainText('The Bin is empty.');
      await page.locator('.sheet .way-out [data-act="close"]').click();
    }
    await expect(card(page, 'binned by mistake')).toHaveCount(1);
  }
});

test('the Bin is emptied only after asking', async ({ page }) => {
  await page.goto('/');
  await jot(page, 'Made-up: really gone');
  await held(page, 'really gone');
  await page.locator('.hold-menu [data-hold="delete"]').click();
  await page.locator('.ask .ask-yes').click();
  await page.locator('#settings-btn').click();
  await page.locator('.sheet [data-act="open-bin"]').click();
  await page.locator('.sheet [data-act="empty-bin"]').click();
  await page.locator('.ask [data-ask="no"]').click();
  expect((await scraps(page)).some((s) => s.text.includes('really gone'))).toBe(true);
  await page.locator('.sheet [data-act="empty-bin"]').click();
  await page.locator('.ask .ask-yes').click();
  await expect(page.locator('.sheet')).toContainText('The Bin is empty.');
  expect((await scraps(page)).some((s) => s.text.includes('really gone'))).toBe(false);
});

test('a deleted project leaves its updates as a page, and Undo puts everything back', async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 850 });
  await page.goto('/');
  await started(page);
  await makeProject(page, 'Made-up plan');
  await jot(page, 'Made-up: inside the plan');
  await page.locator('#plog .log-words').fill('Interview booked');
  await page.locator('#plog .log-words').press('Enter');
  await expect(page.locator('#plog .log-text').first()).toHaveValue('Interview booked');
  await page.locator('#project-head [data-proj="settings"]').click();
  await page.locator('.project-set [data-set="delete"]').click();
  await page.locator('.ask [data-ask-pick="keep"]').click();
  await expect(card(page, 'inside the plan')).toHaveCount(1);
  await expect(card(page, 'Made-up plan: updates')).toHaveCount(1);
  await page.locator('#toast button', { hasText: 'Undo' }).click();
  await expect(page.locator('#view-wall .folder', { hasText: 'Made-up plan' })).toHaveCount(1);
  await expect(card(page, 'Made-up plan: updates')).toHaveCount(0);
  const all = (await scraps(page)).filter((s) => !s.binned);
  const project = all.find((s) => s.title === 'Made-up plan');
  expect(project.text).toContain('Interview booked');
  expect(all.find((s) => s.text === 'Made-up: inside the plan').project).toBe(project.id);
});

test('Archive asked from a card keeps words another device added meanwhile, and has Undo', async ({ page }) => {
  await page.goto('/');
  await jot(page, 'Made-up: archive me');
  await held(page, 'archive me');
  await page.locator('.hold-menu [data-hold="archive"]').click();
  await elsewhere(page, 'Made-up: archive me', { text: 'Made-up: archive me, with more from the phone' });
  await page.waitForTimeout(2600); // the page has looked again
  await page.locator('.ask .ask-yes').click();
  await expect.poll(async () => (await scraps(page)).find((s) => s.archived && s.text.startsWith('Made-up: archive me'))?.text).toBe('Made-up: archive me, with more from the phone');
  await page.locator('#toast button', { hasText: 'Undo' }).click();
  await expect(card(page, 'with more from the phone')).toHaveCount(1);
});

test('project settings and a new stage keep what another device wrote on the project', async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 850 });
  await page.goto('/');
  await started(page);
  await makeProject(page, 'Made-up two devices');
  await page.locator('#project-head [data-proj="settings"]').click();
  await elsewhere(page, 'Made-up two devices', { text: 'Written on the phone' });
  await page.waitForTimeout(2600);
  await page.locator('.project-set #set-name').fill('Made-up renamed');
  await page.locator('.project-set [data-set="save"]').click();
  await expect.poll(async () => (await scraps(page)).find((s) => s.title === 'Made-up renamed')?.text).toBe('Written on the phone');
  await page.locator('#project-head [data-stage-add]').first().click();
  await elsewhere(page, 'Made-up renamed', { text: 'Written on the phone, twice' });
  await page.waitForTimeout(2600);
  await page.locator('.ask #ask-text').fill('Shoot day');
  await page.locator('.ask .ask-yes').click();
  await expect.poll(async () => (await scraps(page)).find((s) => s.title === 'Made-up renamed')).toMatchObject({ text: 'Written on the phone, twice', stages: [{ name: 'Started' }, { name: 'Shoot day' }] });
});
