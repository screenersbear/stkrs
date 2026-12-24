// The keyboard on the Mac (2026-12-24): Tab stays in what is open, closing gives the focus back, and Escape folds what
// is open inside a note before it closes the note.
import { expect, test } from '@playwright/test';
import { jot, noteUp, started } from './_helpers.mjs';

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'a real keyboard');
  await page.addInitScript(() => localStorage.setItem('stkrs-how-seen', '1'));
  await page.goto('/');
  await started(page);
  await jot(page, 'Made-up: call the framer');
});
const opened = (page) => page.locator('#view-wall .card-open', { hasText: 'call the framer' });
const openIt = async (page) => {
  await opened(page).focus();
  await page.keyboard.press('Enter');
  await noteUp(page, '.sheet');
};
const inside = (page, box) => page.evaluate((s) => !!document.activeElement.closest(s), box);

test('Tab goes round an open note, and closing it gives the focus back to its card', async ({ page }) => {
  await openIt(page);
  for (let i = 0; i < 40; i += 1) {
    await page.keyboard.press('Tab');
    expect(await inside(page, '.sheet')).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('.sheet')).toHaveCount(0);
  await expect(opened(page)).toBeFocused();
});

test('Escape folds More, Color and the phase question first, then closes the note', async ({ page }) => {
  await openIt(page);
  await page.locator('.sheet [data-act="more"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.sheet [data-act="color"]')).toBeVisible();
  await expect(page.locator('.sheet [data-act="more"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.sheet [data-act="color"]')).toHaveCount(0);
  await page.locator('.sheet [data-act="phase"]').first().click();
  await page.locator('.sheet [data-became="shoot"]').click();
  await expect(page.locator('.sheet .phase-ask')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.sheet .phase-ask')).toHaveCount(0);
  await expect(page.locator('.sheet')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.sheet')).toHaveCount(0);
});

test('a popup over the note holds Tab too, and gives the focus back to the note', async ({ page }) => {
  await openIt(page);
  await page.locator('.sheet [data-act="project"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.ask')).toBeVisible();
  for (let i = 0; i < 8; i += 1) {
    await page.keyboard.press('Tab');
    expect(await inside(page, '.ask-back')).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('.ask')).toHaveCount(0);
  await expect(page.locator('.sheet [data-act="project"]')).toBeFocused();
});
