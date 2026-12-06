// Nothing jumps while STKRS opens: the row of rings is drawn before the notes arrive, so the green bar and the cards
// under it stay where they first appear. (GitHub's Lighthouse run saw the jump as layout shift and scored 0.81.)
import { test, expect } from '@playwright/test';

for (const path of ['/', '/?phone']) {
  test(`the page does not jump while it opens: ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 823 });
    await page.addInitScript(() => {
      window.shifted = 0;
      new PerformanceObserver((list) => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.shifted += e.value; })
        .observe({ type: 'layout-shift', buffered: true });
    });
    // A slow answer from the engine, as on a busy computer: the page paints before the notes arrive.
    await page.route('**/api/**', async (route) => { await new Promise((r) => setTimeout(r, 400)); await route.continue(); });
    await page.goto(path);
    await expect(page.locator('#side .rings')).toBeVisible();
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => window.shifted)).toBeLessThan(0.05);
  });
}
