// Every way his words could go missing (the audit of 2026-12-24), each one checked. Made-up words only.
import { test, expect } from '@playwright/test';
import { jot, logReady, makeProject, showLog, started } from './_helpers.mjs';

const texts = (page) => page.evaluate(async () => (await (await fetch('./api/scraps')).json()).scraps.map((s) => `${s.title}\n${s.text}`));
const openCard = (page, words) => page.locator('#view-wall .card', { hasText: words }).first().locator('.card-open').click();
const long = `Made-up: ${'one long thought that keeps going '.repeat(6)}until the very end`;
const undo = process.platform === 'darwin' ? 'Meta+z' : 'Control+z';
const all = process.platform === 'darwin' ? 'Meta+a' : 'Control+a';

test('a paragraph typed as the title is kept whole', async ({ page }) => {
  await page.goto('/');
  await started(page);
  await page.locator('#jot-title').click();
  await page.locator('#jot-title').fill(long);
  await page.locator('#capture-text').fill('and a body');
  await page.locator('#capture .jot-save').click();
  await expect.poll(async () => (await texts(page)).some((t) => t.replace(/\s+/g, ' ').includes(`${long} and a body`))).toBe(true);
});

test('a paragraph pasted as an open note’s title goes on in the note', async ({ page }) => {
  await page.goto('/');
  await jot(page, 'Made-up: short words');
  await openCard(page, 'Made-up: short words');
  await page.locator('.sheet #title-words').fill(long);
  await page.locator('.sheet #title-words').press('Enter');
  await expect.poll(async () => (await texts(page)).some((t) => t.replace(/\s+/g, ' ').includes(`${long} Made-up: short words`))).toBe(true);
  await expect.poll(() => page.locator('.sheet #words').evaluate((el) => el.value)).toMatch(/until the very end\nMade-up: short words$/);
});

test('an update not sent yet is still there when the page opens again', async ({ page }) => {
  await page.goto('/');
  await jot(page, 'Made-up: page with a waiting update', { asPage: true });
  await openCard(page, 'page with a waiting update');
  await logReady(page);
  await showLog(page);
  await page.locator('.sheet .log-words').fill('Called the made-up venue');
  await page.locator('.sheet [data-act="close"]').first().click();
  await page.locator('.sheet').waitFor({ state: 'detached' });
  await page.reload();
  await started(page);
  await openCard(page, 'page with a waiting update');
  await logReady(page);
  await showLog(page);
  await expect(page.locator('.sheet .log-words')).toHaveValue('Called the made-up venue');
  await page.locator('.sheet .log-words').press('Enter');
  await expect(page.locator('.sheet .log-text').first()).toHaveValue('Called the made-up venue');
  await expect(page.locator('.sheet .log-words')).toHaveValue('');
});

test('words typed in an open note while the engine is away are held, shown and saved later', async ({ page }) => {
  await page.goto('/');
  await jot(page, 'Made-up: engine goes away');
  await openCard(page, 'engine goes away');
  await page.route('**/api/save', (route) => route.abort());
  await page.locator('.sheet #words').fill('Made-up: engine goes away, and these words stay');
  await expect(page.locator('#toast')).toContainText('Not saved yet');
  await page.locator('.sheet [data-act="close"]').first().click();
  await page.reload();
  await started(page);
  await expect(page.locator('#view-wall .card', { hasText: 'and these words stay' })).toHaveCount(1);
  await page.unroute('**/api/save');
  await expect.poll(() => texts(page), { timeout: 9000 }).toContain('\nMade-up: engine goes away, and these words stay');
  expect((await texts(page)).filter((t) => t.includes('engine goes away'))).toHaveLength(1);
});

test('a page brings back words typed over, and a Return', async ({ page }) => {
  await page.goto('/');
  await jot(page, 'Made-up: paragraph one\nParagraph two', { asPage: true });
  await openCard(page, 'paragraph one');
  const words = page.locator('.sheet #words');
  await words.click();
  await page.keyboard.press(all);
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData('text/plain', 'x');
    document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  });
  await expect(words).toHaveText('x');
  await page.keyboard.press(undo);
  await expect(words).toContainText('paragraph one');
  await expect(words).toContainText('Paragraph two');
  await page.keyboard.press(all);
  await page.keyboard.press('Enter');
  await expect(words).not.toContainText('paragraph one');
  await page.keyboard.press(undo);
  await expect(words).toContainText('paragraph one');
  await expect.poll(() => texts(page)).toContain('\nMade-up: paragraph one\nParagraph two');
});

test('after Save on the Mac the next thought can be typed at once', async ({ page }, info) => {
  await page.goto('/');
  await jot(page, 'Made-up: first of two');
  test.skip(await page.evaluate(() => document.documentElement.classList.contains('phone')), 'the phone puts its keyboard away');
  await page.keyboard.type('Made-up: second of two');
  await expect(page.locator('#jot-title')).toHaveValue('Made-up: second of two');
  expect(info.errors).toEqual([]);
});

test('Command-N in a project’s notebook opens the bar', async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 850 });
  await page.goto('/');
  await started(page);
  await makeProject(page, 'Made-up project');
  await page.locator('#project-head [data-nb="notebook"]').click();
  await page.evaluate(() => window.bwCapture());
  await page.keyboard.type('Made-up: caught in the notebook');
  await expect(page.locator('#jot-title')).toHaveValue('Made-up: caught in the notebook');
  await expect(page.locator('#jot-title')).toBeVisible();
});

test('the first press after a half-typed item lands, and the item is kept', async ({ page }) => {
  await page.goto('/');
  await jot(page, 'milk\neggs', { list: true });
  await openCard(page, 'milk');
  await page.locator('.sheet .item-words[data-add]').click();
  await page.keyboard.type('flour');
  await page.locator('.sheet .tick').first().click();
  await expect.poll(async () => (await texts(page)).some((t) => t.includes('- [x] milk') && t.includes('- [ ] flour'))).toBe(true);
});

test('a photo picked for a note not saved yet comes back with its draft', async ({ page }) => {
  await page.goto('/');
  await started(page);
  await page.locator('#jot-title').click();
  await page.locator('#jot-title').fill('Made-up: with a file');
  await page.locator('#jot-file').setInputFiles({ name: 'made-up.txt', mimeType: 'text/plain', buffer: Buffer.from('made up') });
  await expect.poll(() => page.evaluate(() => localStorage.getItem('stkrs-draft-files'))).toBe('1');
  await page.reload();
  await started(page);
  await expect(page.locator('#jot-picked')).toContainText('made-up.txt');
  await page.locator('#jot-title').click();
  await page.locator('#capture .jot-save').click();
  await expect(page.locator('#view-wall .card', { hasText: 'Made-up: with a file' })).toHaveCount(1);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('stkrs-draft-files'))).toBe(null);
});

test('words typed less than a moment before the page goes are kept', async ({ page }) => {
  await page.goto('/');
  await jot(page, 'Made-up: quick words');
  await openCard(page, 'Made-up: quick words');
  await page.locator('.sheet #words').fill('Made-up: quick words, the last ones');
  await page.reload();
  await started(page);
  await expect(page.locator('#view-wall .card', { hasText: 'the last ones' })).toHaveCount(1);
});
