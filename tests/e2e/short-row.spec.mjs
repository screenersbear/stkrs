// THE BUTTON ROW UNDER A NOTE STAYS SHORT (Starky, 2026-12-21: "this is taking up too much space. it can be more
// economical"): one row in the Mac's notebook however narrow its column, each word centered close under its ring. The
// wall's section titles once pushed the words down and to the right. Made-up notes only.
import { test, expect } from '@playwright/test';
import { jot, started, skipStages } from './_helpers.mjs';

const row = (page) => page.locator('.sheet .acts').evaluate((acts) => ({
  tops: new Set([...acts.querySelectorAll('.ring-btn')].map((b) => Math.round(b.getBoundingClientRect().top))).size,
  tall: acts.offsetHeight,
  words: [...acts.querySelectorAll('.act')].map((a) => {
    const [ring, word] = [a.querySelector('.ring-btn').getBoundingClientRect(), a.querySelector('.sh').getBoundingClientRect()];
    return { off: Math.abs(word.left + word.width / 2 - ring.left - ring.width / 2), under: word.top - ring.bottom };
  }),
}));

for (const width of [900, 1440, 1920]) {
  test(`in a notebook at ${width}px the buttons are one short row, More's too`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-chrome', 'the short row is for a mouse; a finger keeps the big rings');
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await started(page);
    await page.locator('#view-wall [data-new-project]').click();
    await page.keyboard.type('Made-up zine');
    await page.keyboard.press('Enter');
    await skipStages(page);
    await jot(page, 'Cover ideas\nthree made-up covers', { asPage: true });
    await page.locator('.nb-tab[data-nb="notebook"]').click();
    await page.locator('.nb-page').first().click();
    await expect(page.locator('.sheet.docked .acts')).toBeVisible();
    for (const more of [false, true]) {
      if (more) await page.locator('.sheet .acts [data-act="more"]').click();
      const got = await row(page);
      expect(got.tops).toBe(1);
      expect(got.tall).toBeLessThanOrEqual(76);
      for (const word of got.words) {
        expect(word.off).toBeLessThanOrEqual(1);
        expect(word.under).toBeLessThanOrEqual(6);
      }
    }
  });
}
