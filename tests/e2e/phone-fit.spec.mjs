// The phone page always fits its screen (Starky, 2026-12-06: "the settings button is off screen partly" and "you
// shouldnt be able to scroll to the left or right"): at every text size, on a small and a usual phone, nothing
// reaches past the right edge, on the wall, in Options and in an open note.
import { test, expect } from '@playwright/test';

const past = (page) => page.evaluate(() => {
  const w = innerWidth;
  const wide = [...document.querySelectorAll('.win-bar *, main *, .sheet *')]
    .filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.height && b.right > w + 0.5 && e.checkVisibility(); })
    .map((e) => e.className?.baseVal ?? e.className);
  return { wide, sideways: document.documentElement.scrollWidth - w };
});

for (const width of [320, 390]) {
  for (const size of ['-2', '2', '10']) {
    test(`a ${width}px phone at text size ${size} fits, with nothing to scroll sideways`, async ({ page }) => {
      await page.setViewportSize({ width, height: 760 });
      await page.addInitScript((s) => localStorage.setItem('stkrs-text-size', s), size);
      await page.goto('/?phone');
      await page.locator('#capture-text').fill('A note with a fairly long title to see that the card still fits');
      await page.locator('#capture .capture-go').click();
      await page.locator('.ask [data-ask="no"]').click(); // no title for this one
      await expect(page.locator('#view-wall .card').first()).toBeVisible();
      await expect(page.locator('#settings-btn')).toBeInViewport({ ratio: 1 });
      expect(await past(page)).toEqual({ wide: [], sideways: 0 });
      await page.locator('#view-wall .card .card-open').first().click();
      await expect(page.locator('.sheet')).toBeVisible();
      expect((await past(page)).sideways).toBe(0);
      await page.locator('.sheet [data-act="close"]').first().click();
      await page.locator('#settings-btn').click();
      await expect(page.locator('#text-size')).toHaveValue(size);
      expect((await past(page)).sideways).toBe(0);
    });
  }
}
