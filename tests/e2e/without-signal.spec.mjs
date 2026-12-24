// The phone after an update, opened without signal (2026-12-24: only the bare page had been kept, so it had no buttons).
// The site is built for real, twice, and served from here; then the server goes away.
import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const built = (name) => {
  const out = mkdtempSync(join(tmpdir(), 'stkrs-site-'));
  execFileSync(process.execPath, ['tools/build-site.mjs', out], { stdio: 'pipe', env: { ...process.env, GITHUB_SHA: name } });
  return out;
};

test('an updated phone opens whole without signal', async ({ page, browserName }) => {
  test.setTimeout(90_000);
  test.skip(browserName !== 'chromium', 'cutting the server under a service worker is only steady in Chromium');
  let site = built('build-one');
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    const file = path === '/' ? '/index.html' : path;
    try { const body = readFileSync(join(site, file)); res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }); res.end(body); } catch { res.writeHead(404); res.end(); }
  });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  const url = `http://127.0.0.1:${server.address().port}/?phone`;
  const caches = () => page.evaluate(() => window.caches.keys());
  try {
    await page.goto(url);
    await page.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; });
    await expect.poll(caches).toEqual(['stkrs-build-one']);
    site = built('build-two');
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    await expect.poll(caches, { timeout: 15_000 }).toEqual(['stkrs-build-two']);
    server.closeAllConnections();
    await new Promise((done) => { server.close(done); });
    await page.goto(url);
    await expect(page.locator('.ring-btn svg').first()).toBeAttached();
    expect(await page.evaluate(() => [...document.styleSheets].length)).toBeGreaterThan(0);
  } finally { server.close(); }
});
