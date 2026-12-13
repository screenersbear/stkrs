// The jot bar takes a tap anywhere on it (Starky, 2026-12-06: "I cant tap the bar to type though on the phone"):
// its padded edges start typing too; its buttons still do their own job.
import { test, expect } from '@playwright/test';

test('on the Mac a tap on the bar\'s edge or on the blinking block starts typing', async ({ page }) => {
  await page.goto('/');
  const bar = page.locator('#capture');
  const box = page.locator('#capture-text');
  await bar.click({ position: { x: 4, y: 4 } });
  await expect(box).toBeFocused();
  await box.blur();
  await page.locator('#capture .block').click({ force: true });
  await expect(box).toBeFocused();
  await expect(bar.locator('#jot-title')).toBeHidden(); // the Mac keeps its bar as it was
  await expect(bar.locator('.jot-save')).toBeHidden();
});

// The phone (handoff 15, 2026-12-13): the bar at rest is only "What's loose?" and the +. A tap anywhere on it, its
// edges too, opens the green box with the cursor in the title.
test('a tap on the phone bar\'s edge, or on the +, opens the box with the cursor in the title', async ({ page }) => {
  await page.goto('/?phone');
  const bar = page.locator('#capture');
  const title = page.locator('#jot-title');
  await expect(title).toHaveAttribute('placeholder', 'What’s loose?');
  for (const hidden of ['.jot-list', '.jot-page', '.jot-attach', '.jot-save', '.jot-x', '.jot-box']) await expect(bar.locator(hidden)).toBeHidden();
  await bar.click({ position: { x: 4, y: 4 } });
  await expect(title).toBeFocused();
  await expect(bar).toHaveClass(/open/);
  await bar.locator('.jot-x').click();
  await expect(bar).not.toHaveClass(/open/);
  await bar.locator('.capture-go').click();
  await expect(title).toBeFocused();
  await expect(bar).toHaveClass(/open/);
});

test('the Checklist switch in the box switches, and Save keeps', async ({ page }) => {
  await page.goto('/?phone');
  await page.locator('#jot-title').click();
  await page.locator('#capture .jot-list').click();
  await expect(page.locator('#capture .jot-list')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#capture .jot-list').click();
  await expect(page.locator('#capture .jot-list')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#jot-title').fill('Edge tap note');
  await page.locator('#capture .jot-save').click();
  await expect(page.locator('.ask')).toHaveCount(0); // the title was asked first: no popup after
  await expect(page.locator('#view-wall .card', { hasText: 'Edge tap note' })).toBeVisible();
  await expect(page.locator('#capture')).not.toHaveClass(/open/);
});

// The open box fills the screen at every width and text size, and every button in it stays on screen and easy to tap.
for (const width of [320, 390]) {
  for (const size of ['2', '10']) {
    test(`on a ${width}px phone at text size ${size} the open box fills the screen, its buttons in reach`, async ({ page }) => {
      await page.setViewportSize({ width, height: 760 });
      await page.addInitScript((s) => localStorage.setItem('stkrs-text-size', s), size);
      await page.goto('/?phone');
      await page.locator('#jot-title').click();
      const bar = await page.locator('#capture').boundingBox();
      expect(bar.x).toBe(0);
      expect(bar.width).toBe(width);
      expect(bar.height).toBeGreaterThan(740);
      const title = await page.locator('#capture .jot-head').boundingBox();
      const body = await page.locator('#capture .jot-box').boundingBox();
      expect(body.y).toBeGreaterThanOrEqual(title.y + title.height - 1); // the title on top
      expect(body.y + body.height).toBeGreaterThan(740); // the green runs down to the bottom
      for (const tool of ['.jot-x', '.jot-list', '.jot-page', '.jot-save', '.jot-attach']) {
        const b = await page.locator(`#capture ${tool}`).boundingBox();
        expect(b.width).toBeGreaterThanOrEqual(36);
        expect(b.height).toBeGreaterThanOrEqual(36);
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width).toBeLessThanOrEqual(width);
      }
    });
  }
}

// Starky, 2026-12-09: "make it when you select checklist in typing box that you cant delete the bullet point itself".
test('with Checklist on, Backspace never takes a ring; on an empty line it goes back up', async ({ page }) => {
  await page.goto('/');
  const box = page.locator('#capture-text');
  await page.locator('#capture .jot-list').click();
  await expect(box).toHaveValue('○ ');
  await box.press('Backspace');
  await box.press('Backspace');
  await expect(box).toHaveValue('○ '); // the first ring stays
  await box.pressSequentially('milk');
  await box.press('Enter');
  await expect(box).toHaveValue('○ milk\n○ ');
  await box.press('Backspace'); // an empty line: it goes, back to the end of milk
  await expect(box).toHaveValue('○ milk');
  await box.press('Enter');
  await box.pressSequentially('eggs');
  for (let i = 0; i < 4; i += 1) await box.press('Backspace'); // the word goes, its ring stays
  await expect(box).toHaveValue('○ milk\n○ ');
  await box.press('Backspace');
  await box.press('Backspace');
  await expect(box).toHaveValue('○ mil');
  await box.press('Shift+Home');
  await box.press('Backspace'); // a whole line picked and taken: its ring comes back
  await expect(box).toHaveValue('○ ');
});
