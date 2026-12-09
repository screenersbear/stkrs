// OLDER SAFARI (Starky, 2026-12-09: an iPad mini 3 on iOS 12.5 could not load the site). The Pages build writes a copy
// of the code and styles that Safari 12 can read in old/ (tools/build-site.mjs). Here the copy is built for real and
// served under old/, the page is forced onto it with ?old, and it must work just like today's. Made-up notes.
import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { watch } from './_helpers.mjs';

let site = '';
test.beforeAll(() => {
  site = mkdtempSync(join(tmpdir(), 'stkrs-site-'));
  execFileSync(process.execPath, ['tools/build-site.mjs', site], { stdio: 'pipe' });
});

async function serveOld(page) {
  await page.route(/\/old\//, (route) => {
    const path = join(site, new URL(route.request().url()).pathname.replace(/^.*?\/old\//, 'old/'));
    if (!existsSync(path)) return route.fulfill({ status: 404, body: '' });
    const type = path.endsWith('.css') ? 'text/css' : 'text/javascript';
    return route.fulfill({ status: 200, contentType: type, body: readFileSync(path) });
  });
}

test('the old copy runs the wall: notes kept once, a card opens, the pin pins', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  const loaded = [];
  page.on('request', (r) => loaded.push(new URL(r.url()).pathname));
  await serveOld(page);
  await page.goto('/?phone&old');
  await expect(page.locator('html')).toHaveClass(/\bold\b/);
  for (const words of ['Made-up: first thought', 'Made-up: second thought']) {
    await page.locator('#capture-text').fill(words);
    await page.locator('#capture .capture-go').click();
    await page.locator('.ask [data-ask="no"]').click();
  }
  const cards = page.locator('#view-wall .card:not(.folder):not(.card-row)');
  await expect(cards).toHaveCount(2); // kept once each: only the old copy is running
  expect(loaded).toContain('/old/app.js');
  expect(loaded).toContain('/old/old-safari-fixes.js');
  const sheets = await page.evaluate(() => [...document.styleSheets].map((s) => new URL(s.href).pathname).filter((p) => p.endsWith('.css')));
  expect(sheets.length).toBeGreaterThan(5);
  expect(sheets.filter((p) => !p.startsWith('/old/styles/'))).toEqual([]); // every style in use is the copy's
  await cards.first().locator('.card-pin').click();
  await expect(page.locator('#toast')).toContainText('Pinned to the top.');
  await cards.first().locator('.card-top span').first().click();
  await expect(page.locator('.sheet.show')).toBeVisible();
  const font = await page.evaluate(() => document.fonts.check('16px Figtree'));
  expect(font).toBe(true);
  expect(problems).toEqual([]);
});

test('today\'s browsers never load the old copy', async ({ page }) => {
  const loaded = [];
  page.on('request', (r) => loaded.push(new URL(r.url()).pathname));
  await page.goto('/?phone');
  await expect(page.locator('#capture-text')).toBeVisible();
  await expect(page.locator('html')).not.toHaveClass(/\bold\b/);
  expect(loaded.filter((p) => p.includes('/old/'))).toEqual([]);
});

test('the old copy holds no code newer than Safari 12 can read', () => {
  const app = readFileSync(join(site, 'old/app.js'), 'utf8');
  expect(app.startsWith("import './old-safari-fixes.js';")).toBe(true);
  for (const file of ['old/app.js', 'old/logic/stages.mjs', 'old/data/idb.js', 'old/logic/words.mjs']) {
    const code = readFileSync(join(site, file), 'utf8');
    expect(code).not.toMatch(/\?\.[a-zA-Z_$[(]|\?\?/);
  }
  const frame = readFileSync(join(site, 'old/styles/frame.css'), 'utf8');
  expect(frame).not.toMatch(/(^|[;{\s])inset\s*:/);
  expect(readFileSync(join(site, 'old/styles/base.css'), 'utf8')).toContain('../../fonts/');
});
