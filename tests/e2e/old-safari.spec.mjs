// OLDER SAFARI (Starky, 2026-12-09: an iPad mini 3 on iOS 12.5 could not load the site). The Pages build writes a copy
// of the code and styles that Safari 12 can read in old/ (tools/build-site.mjs). Here the copy is built for real and
// served under old/, the page is forced onto it with ?old, and it must work just like today's. Made-up notes.
import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Script } from 'node:vm';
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
  expect(loaded.filter((p) => p.startsWith('/old/') && p.endsWith('.js'))).toEqual(['/old/app.js']); // one plain script
  expect(await page.locator('script[src="old/app.js"]').getAttribute('type')).toBeNull();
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
  expect(() => new Script(app)).not.toThrow(); // a plain script: no import, export or import.meta
  expect(app).not.toMatch(/\bimport\s*\(|import\.meta/);
  expect(app).not.toMatch(/\?\.[a-zA-Z_$[(]|\?\?/);
  expect(app.indexOf('tools/old-safari-fixes.js')).toBeLessThan(app.indexOf('// ui/app.js')); // the fixes come first
  expect(app.indexOf('tools/old-safari-fixes.js')).toBeGreaterThan(0);
  const frame = readFileSync(join(site, 'old/styles/frame.css'), 'utf8');
  expect(frame).not.toMatch(/(^|[;{\s])inset\s*:/);
  expect(readFileSync(join(site, 'old/styles/base.css'), 'utf8')).toContain('../../fonts/');
});

// What iOS 12 (his iPad mini 3) lacks, taken away from today's browser: no navigator.maxTouchPoints, no pointer events.
// The iPad must still read as a touch screen and get the Mac look, and the app must start (icons, rings, the wall).
test('an iPad on iOS 12 starts the old copy with the Mac look', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ viewport: { width: 768, height: 1024 }, screen: { width: 768, height: 1024 }, hasTouch: true, baseURL });
  const page = await context.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => undefined });
    delete window.PointerEvent;
    delete Element.prototype.replaceChildren;
  });
  const problems = watch(page, new URL(baseURL).origin);
  await serveOld(page);
  await page.goto('/?phone&old');
  await expect(page.locator('html')).toHaveClass(/\bmac\b/);
  await expect(page.locator('html')).toHaveClass(/\btablet\b/);
  await expect(page.locator('#search-btn svg')).toBeVisible();
  await expect(page.locator('#side .ring').first()).toBeVisible();
  await page.locator('#capture-text').fill('Made-up: from the old iPad');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click();
  await expect(page.locator('#view-wall .card:not(.folder):not(.card-row)')).toHaveCount(1);
  await expect(page.locator('text=could not start')).toHaveCount(0);
  expect(problems).toEqual([]);
  await context.close();
});
