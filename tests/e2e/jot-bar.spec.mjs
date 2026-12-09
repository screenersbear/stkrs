// The jot bar takes a tap anywhere on it (Starky, 2026-12-06: "I cant tap the bar to type though on the phone"):
// its padded edges and the blinking block start typing too; its buttons still do their own job.
import { test, expect } from '@playwright/test';

test('a tap on the bar\'s edge or on the blinking block starts typing', async ({ page }) => {
  await page.goto('/?phone');
  const bar = page.locator('#capture');
  const box = page.locator('#capture-text');
  await bar.click({ position: { x: 4, y: 4 } });
  await expect(box).toBeFocused();
  await box.blur();
  const size = await bar.boundingBox();
  await bar.click({ position: { x: 40, y: size.height - 3 } });
  await expect(box).toBeFocused();
  await box.blur();
  await page.locator('#capture .block').click({ force: true });
  await expect(box).toBeFocused();
});

test('the Checklist switch on the bar still switches, and the + still keeps', async ({ page }) => {
  await page.goto('/?phone');
  await page.locator('#capture .jot-list').click();
  await expect(page.locator('#capture .jot-list')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#capture .jot-list').click();
  await page.locator('#capture-text').fill('Edge tap note');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  await expect(page.locator('#view-wall .card', { hasText: 'Edge tap note' })).toBeVisible();
});

// "the icons are taking too much space here" (Starky, 2026-12-06, a phone screenshot): the paperclip, the
// Checklist switch and the + squeezed the writing into a column a few words wide. On a phone they stay small, so the
// writing keeps the whole width once he types, and the tools sit in a row under it.
for (const width of [320, 390]) {
  for (const size of ['2', '10']) {
    test(`on a ${width}px phone at text size ${size} the writing has the whole jot bar`, async ({ page }) => {
      await page.setViewportSize({ width, height: 760 });
      await page.addInitScript((s) => localStorage.setItem('stkrs-text-size', s), size);
      await page.goto('/?phone');
      await page.locator('#capture-text').fill('the icons are taking too much space here.');
      const bar = await page.locator('#capture').boundingBox();
      const words = await page.locator('#capture .jot-box').boundingBox();
      expect(words.width / bar.width).toBeGreaterThan(0.85);
      const go = await page.locator('#capture .capture-go').boundingBox();
      expect(go.y).toBeGreaterThanOrEqual(words.y + words.height - 1); // the tools sit under the writing
      for (const tool of ['.jot-attach', '.jot-list', '.capture-go']) {
        const b = await page.locator(`#capture ${tool}`).boundingBox();
        expect(b.width).toBeGreaterThanOrEqual(36); // still an easy tap
        expect(b.height).toBeGreaterThanOrEqual(36);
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
