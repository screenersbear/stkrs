// The wall keeps its place (Starky, 2026-12-07: "when I scroll down on desktop to loose notes that aren't pinned and
// stop scrolling, the screen keeps jumping up a bit to the pinned ones"). The wall is drawn again whenever something
// changes (a sync, a font, his text size); drawing it again must leave him where he scrolled to.
import { test, expect } from '@playwright/test';

test('the Mac: drawing the wall again leaves it where he scrolled', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.goto('/');
  await expect(page.locator('#view-wall .card').first()).toBeVisible();
  for (let i = 0; i < 14; i += 1) {
    await page.locator('#capture-text').fill(`Made-up note ${i} with enough words to take some room on the wall`);
    await page.locator('#capture .capture-go').click();
    await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  }
  const wall = page.locator('#view-wall');
  const most = await wall.evaluate((el) => el.scrollHeight - el.clientHeight);
  expect(most).toBeGreaterThan(300);
  const at = Math.round(most * 0.8);
  await wall.evaluate((el, y) => { el.scrollTop = y; }, at);
  await page.evaluate(() => window.dispatchEvent(new Event('stkrs-text-size')));
  await page.waitForTimeout(200);
  expect(Math.abs((await wall.evaluate((el) => el.scrollTop)) - at)).toBeLessThanOrEqual(1);
});
