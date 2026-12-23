// Project folders all one size, and New project only the + in its ring (Starky, 2026-12-09). Made-up projects.
import { test, expect } from '@playwright/test';
import { skipStages } from './_helpers.mjs';

for (const where of ['/', '/?phone']) {
  test(`${where === '/' ? 'Mac' : 'Phone'}: every folder the same height, and New project is a lone ring plus`, async ({ page }) => {
    await page.goto(where);
    for (const name of ['Made-up a', 'Made-up a much longer project name that runs over two lines or more']) {
      await page.locator('#view-wall [data-new-project]').click();
      await page.locator('.ask input, .ask textarea').first().fill(name);
      await page.locator('.ask [data-ask="yes"]').click();
      await skipStages(page);
      await page.locator('#project-head [data-proj="back"]').click();
    }
    const folders = page.locator('#view-wall .folder:not(.folder-new)');
    await expect(folders).toHaveCount(2);
    const [a, b] = [await folders.nth(0).boundingBox(), await folders.nth(1).boundingBox()];
    expect(Math.abs(a.height - b.height)).toBeLessThan(1);
    const add = page.locator('#view-wall [data-new-project]');
    await expect(add).toHaveAttribute('aria-label', 'New project');
    await expect(add).toHaveText('');
    const ring = await add.locator('.ring-btn').boundingBox();
    expect(Math.abs(ring.width - ring.height)).toBeLessThan(1);
  });
}
