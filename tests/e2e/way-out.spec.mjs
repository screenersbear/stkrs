// EVERY ASK HAS A WAY OUT (handoff 25; Starky, 2026-12-21: "i had to esc. out of there with no cancel button"). Each
// panel, sheet and popup shows a named button that closes it and changes nothing. Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot, openMove, press, started } from './_helpers.mjs';

const card = (page, words) => page.locator('#view-wall .card', { hasText: words });

for (const where of ['/', '/?phone']) {
  const look = where === '/' ? 'Mac' : 'Phone';
  test(`${look}: Move, the kinds, Color, a phase, Options and New project each close with a named button`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await started(page);
    await jot(page, 'Made-up way out');
    await card(page, 'Made-up way out').first().locator('.card-open').click();
    const sheet = page.locator('.sheet');
    await openMove(page);
    await sheet.locator('.move-panel .way-out button', { hasText: 'Cancel' }).click();
    await expect(sheet.locator('.move-panel')).toHaveCount(0);
    await sheet.locator('[data-act="kind"]').first().click();
    await sheet.locator('.kind-panel .way-out button', { hasText: 'Cancel' }).click();
    await expect(sheet.locator('.kind-panel')).toHaveCount(0);
    await press(page, 'color');
    await sheet.locator('.tint-panel button', { hasText: 'Close' }).click();
    await expect(sheet.locator('.tint-panel')).toHaveCount(0);
    await sheet.locator('.phase-line').click();
    await sheet.locator('[data-became="video"]').click();
    await sheet.locator('.phase-ask [data-phase-cancel]').click();
    await expect(sheet.locator('.phase-ask')).toHaveCount(0);
    await expect(sheet.locator('.phase-picked')).toHaveCount(0); // nothing marked
    await sheet.locator('[data-act="close"]').first().click();
    await expect(card(page, 'Made-up way out').first()).not.toContainText('video');
    await page.locator('#settings-btn').click();
    await page.locator('.sheet .options .way-out button', { hasText: 'Close' }).click();
    await expect(page.locator('.sheet')).toHaveCount(0);
    const folders = await page.locator('#view-wall .folder:not(.folder-new)').count();
    await page.locator('#view-wall [data-new-project]').click();
    await page.locator('.ask [data-ask="no"]', { hasText: 'Not now' }).click();
    await expect(page.locator('.ask')).toHaveCount(0);
    await expect(page.locator('#view-wall .folder:not(.folder-new)')).toHaveCount(folders);
    expect(problems).toEqual([]);
  });
}
