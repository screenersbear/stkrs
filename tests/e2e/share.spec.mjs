// Share (Starky, 2026-12-12: "add a share button and add options to share: pdf, a shareable card that's basically a
// jpeg, or a link"). The share ring at the top of an open note offers PDF, Card and Link. The browser's own share
// sheet is switched off here, so each one lands where it can be checked: the Mac app's Downloads (the demo's
// stand-in), a download, or the clipboard.
import { test, expect } from '@playwright/test';
import { watch, jot, logReady } from './_helpers.mjs';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
    window.copied = [];
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => { window.copied.push(text); } }, configurable: true });
  });
});

async function openNote(page, text) {
  await page.goto('/');
  await jot(page, text);
  await page.locator('#view-wall .card', { hasText: text.split('\n')[0] }).locator('.card-open').click();
  await page.locator('.sheet [data-act="share"]').click();
  await expect(page.locator('.ask-title')).toHaveText('Share this note');
}

// What left the page: the bytes sent to the Mac app, or a download's name.
function catchOut(page) {
  const out = { sent: '', downloaded: '', names: [] };
  page.on('request', (r) => { if (r.url().includes('/api/share-out')) { out.sent = r.postData() ?? ''; out.names.push(JSON.parse(out.sent).name); } });
  page.on('download', (d) => { out.downloaded = d.suggestedFilename(); out.names.push(out.downloaded); });
  return out;
}

test('share as a card: a 1080 x 1350 picture, shown first, then kept', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  const out = catchOut(page);
  await openNote(page, 'Made-up pier shoot\nBring the long lens');
  await page.locator('.ask [data-ask-pick="card"]').click();
  await expect(page.locator('.ask-title')).toHaveText('Your card is ready');
  const size = await page.locator('.ask-picture').evaluate(async (img) => { await img.decode(); return [img.naturalWidth, img.naturalHeight]; });
  expect(size).toEqual([1080, 1350]);
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('.toast')).toContainText(/Downloads|Downloaded/);
  await expect.poll(() => out.sent || out.downloaded).toBeTruthy();
  if (out.sent) expect(JSON.parse(out.sent).name).toBe('Made-up pier shoot.jpg');
  else expect(out.downloaded).toBe('Made-up pier shoot.jpg');
  expect(problems).toEqual([]);
});

// Starky, 2026-12-12: "if the card cant fit everything, it should be a couple images".
test('a card that cannot fit everything becomes a numbered set, nothing cut off', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  const out = catchOut(page);
  const lines = Array.from({ length: 40 }, (_, i) => `- [ ] Made-up shot ${i + 1} at the pier, wide and then close`);
  await openNote(page, `Made-up long shot list\n${lines.join('\n')}`);
  await page.locator('.ask [data-ask-pick="card"]').click();
  await expect(page.locator('.ask-title')).toHaveText(/^Your [2-9] cards are ready$/);
  const count = Number((await page.locator('.ask-title').textContent()).match(/\d+/)[0]);
  await expect(page.locator('.ask-words')).toContainText('set to swipe through');
  await page.locator('.ask [data-ask="yes"]').click();
  await expect.poll(() => out.names.length).toBe(count);
  expect(out.names).toEqual(Array.from({ length: count }, (_, i) => `Made-up long shot list ${i + 1}.jpg`));
  expect(problems).toEqual([]);
});

test('share as a PDF: real PDF bytes, its page count said first', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  const out = catchOut(page);
  await openNote(page, 'Made-up call sheet\n- [ ] tripod\n- [x] film');
  await page.locator('.ask [data-ask-pick="pdf"]').click();
  await expect(page.locator('.ask-title')).toHaveText('Your PDF is ready');
  await expect(page.locator('.ask-words')).toContainText('1 page.');
  await page.locator('.ask [data-ask="yes"]').click();
  await expect.poll(() => out.sent || out.downloaded).toBeTruthy();
  if (out.sent) {
    const { name, data } = JSON.parse(out.sent);
    expect(name).toBe('Made-up call sheet.pdf');
    expect(Buffer.from(data, 'base64').subarray(0, 8).toString('latin1')).toBe('%PDF-1.4');
  } else expect(out.downloaded).toBe('Made-up call sheet.pdf');
  expect(problems).toEqual([]);
});

test('share as a link: copied, and it opens a read-only copy with no photos and nothing fetched', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await openNote(page, 'Made-up shot list\n- [ ] wide at the pier\n- [x] close on the hands');
  await page.locator('.ask [data-ask-pick="link"]').click();
  await expect(page.locator('.toast')).toContainText('Link copied.');
  const [link] = await page.evaluate(() => window.copied);
  expect(link).toMatch(/^https:\/\/screenersbear\.github\.io\/stkrs\/read\.html#1[zp]\.[A-Za-z0-9_-]+$/);
  expect(link).not.toContain('pier'); // the words are inside the code, not in plain sight
  await page.goto(`/read.html${new URL(link).hash}`);
  await expect(page.locator('.read-title')).toHaveText('Made-up shot list');
  await expect(page.locator('.read-words li.todo')).toHaveText('wide at the pier');
  await expect(page.locator('.read-words li.done')).toHaveText('close on the hands');
  await expect(page).toHaveTitle('Made-up shot list · STKRS');
  expect(problems).toEqual([]);
});

test('a link cut short says so', async ({ page }) => {
  await page.goto('/read.html#1z.broken');
  await expect(page.locator('.read-title')).toHaveText('This link has no note in it');
});

// Starky, 2026-12-13: "when you hit share first ask what to export: the page + log, just the page, or just the log,
// and then the export format".
test('a page with a log asks what goes first: just the log travels without the writing', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  const out = catchOut(page);
  await page.goto('/');
  await page.locator('#view-wall .card', { hasText: 'Manifesto lines' }).locator('.card-open').click();
  const tab = page.locator('.sheet [data-page-tab="log"]');
  if (await tab.isVisible()) await tab.click();
  await logReady(page);
  await page.locator('.sheet #log-words').fill('Made-up: tested the lines on set');
  await page.locator('.sheet #log-words').press('Enter');
  await expect(page.locator('.sheet .log-entry:not(.app)')).toHaveCount(1);
  const share = async () => {
    await page.locator('.sheet [data-act="share"]').click();
    await expect(page.locator('.ask-title')).toHaveText('What should go?');
    await expect(page.locator('.ask [data-ask-pick]')).toHaveText([/Page \+ log/, /Just the page/, /Just the log/]);
  };
  await share();
  await page.locator('.ask [data-ask-pick="log"]').click();
  await expect(page.locator('.ask-title')).toHaveText('Share just the log');
  await page.locator('.ask [data-ask-pick="link"]').click();
  await expect(page.locator('.toast')).toContainText('Link copied.');
  const [link] = await page.evaluate(() => window.copied);
  // Just the page as a PDF: named for the page, no "log".
  await share();
  await page.locator('.ask [data-ask-pick="page"]').click();
  await expect(page.locator('.ask-title')).toHaveText('Share just the page');
  await page.locator('.ask [data-ask-pick="pdf"]').click();
  await expect(page.locator('.ask-title')).toHaveText('Your PDF is ready');
  await page.locator('.ask [data-ask="yes"]').click();
  await expect.poll(() => out.names[0]).toBe('Manifesto lines.pdf');
  // Just the page as a link: the writing travels, the log stays behind.
  await share();
  await page.locator('.ask [data-ask-pick="page"]').click();
  await page.locator('.ask [data-ask-pick="link"]').click();
  await expect.poll(() => page.evaluate(() => window.copied.length)).toBe(2);
  const pageLink = await page.evaluate(() => window.copied[1]);
  await page.goto(`/read.html${new URL(pageLink).hash}`);
  await expect(page.locator('.read-words')).toContainText('Direct with situations');
  await expect(page.locator('.read-words')).not.toContainText('Made-up: tested the lines on set');
  await page.goto(`/read.html${new URL(link).hash}`);
  await expect(page.locator('.read-title')).toHaveText('Manifesto lines');
  await expect(page.locator('.read-words')).toContainText('Made-up: tested the lines on set');
  await expect(page.locator('.read-words')).not.toContainText('Direct with situations');
  expect(problems).toEqual([]);
});

test('a note with no log goes straight to how', async ({ page }) => {
  await openNote(page, 'Made-up plain note');
  await expect(page.locator('.ask [data-ask-pick="both"]')).toHaveCount(0);
});
