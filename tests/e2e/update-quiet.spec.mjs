// The Mac app updates itself, but never while he is using it (Starky, 2026-12-17). The engine is told a version is ready;
// the page's clock is moved on by hand.
import { test, expect } from '@playwright/test';

async function openReady(page) {
  const asked = [];
  await page.clock.install();
  await page.route('**/api/version*', async (route) => {
    const got = await (await route.fetch()).json();
    await route.fulfill({ json: { ...got, update: 'a'.repeat(40) } });
  });
  await page.route('**/api/update', async (route) => { asked.push(Date.now()); await route.fulfill({ json: { ok: true } }); });
  await page.addInitScript(() => { localStorage.setItem('stkrs-how-seen', '1'); });
  await page.goto('/');
  await expect(page.locator('#view-wall .card').first()).toBeVisible();
  await page.keyboard.press('Escape');
  // Time passes, the page asks the engine, and (when it may) settles for a second and a half before it says go.
  const wait = async (ms) => {
    await page.clock.fastForward(ms);
    for (const step of [2000, 1600]) { await page.clock.runFor(step); await page.waitForTimeout(250); }
  };
  await wait(0); // the first look, which loads the watch on whether he is using the page
  return { asked, wait };
}

test('an update waits for two quiet minutes', async ({ page }) => {
  const { asked, wait } = await openReady(page);
  while (await page.locator('.sheet').count()) { await page.keyboard.press('Escape'); await wait(400); }
  await wait(100_000);
  await page.keyboard.press('Shift'); // he is back
  await wait(60_000);
  expect(asked).toHaveLength(0);
  await wait(70_000);
  expect(asked.length).toBeGreaterThan(0);
});

test('words in the jot box hold it for half an hour, and are still there after the restart', async ({ page }) => {
  const { asked, wait } = await openReady(page);
  while (await page.locator('.sheet').count()) { await page.keyboard.press('Escape'); await wait(400); }
  await page.locator('#jot-title').fill('Half a thought');
  await wait(10 * 60_000);
  expect(asked).toHaveLength(0);
  await wait(21 * 60_000);
  expect(asked.length).toBeGreaterThan(0);
  await page.reload();
  await expect(page.locator('#jot-title')).toHaveValue('Half a thought');
});

// Dec 23: STKRS had been closed overnight; opened again, the fix waited until he was busy in it. Now it goes in at once
// when the page has just opened and nothing has been pressed or typed yet.
async function openUntouched(page) {
  const asked = [];
  await page.clock.install();
  await page.route('**/api/version*', async (route) => {
    const got = await (await route.fetch()).json();
    await route.fulfill({ json: { ...got, update: 'a'.repeat(40) } });
  });
  await page.route('**/api/update', async (route) => { asked.push(Date.now()); await route.fulfill({ json: { ok: true } }); });
  await page.addInitScript(() => { localStorage.setItem('stkrs-how-seen', '1'); });
  await page.goto('/');
  await expect(page.locator('#view-wall .card').first()).toBeVisible();
  const steps = async (n) => { for (let i = 0; i < n; i += 1) { await page.clock.runFor(2000); await page.waitForTimeout(150); } };
  return { asked, steps };
}

test('a newer version goes in right after STKRS opens, before anything is pressed', async ({ page }) => {
  const { asked, steps } = await openUntouched(page);
  await steps(5);
  expect(await page.locator('.sheet').count()).toBe(0);
  expect(asked.length).toBeGreaterThan(0);
});

test('once he has pressed something, it waits for him again', async ({ page }) => {
  const { asked, steps } = await openUntouched(page);
  await page.keyboard.press('Shift');
  await steps(10);
  expect(asked).toHaveLength(0);
});
