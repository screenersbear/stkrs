// THE EDGES OF THE SCREEN (Starky, 2026-12-06: "the bottom of the phone screen breaks when you swipe up and it's just
// white"). The halftone runs into the iPhone's home-bar space and a swipe past the end never bounces.
import { test, expect } from '@playwright/test';

test('the foot of the wall: the halftone runs into the home-bar space and a swipe past the end never bounces', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/');
  await expect(page.locator('#view-wall .halftone')).toBeVisible();
  // Stand in for an iPhone's home bar (Chromium reports no safe area of its own).
  await page.evaluate(() => document.documentElement.style.setProperty('--safe-bottom', '34px'));
  await expect(page.locator('main')).toHaveCSS('overscroll-behavior-y', 'none');
  await expect(page.locator('#view-wall')).toHaveCSS('overscroll-behavior-y', 'none');
  const gap = await page.evaluate(() => {
    const scroller = [document.querySelector('#view-wall'), document.querySelector('.middle'), document.getElementById('main')].find((el) => el && el.scrollHeight > el.clientHeight && getComputedStyle(el).overflowY === 'auto');
    scroller.scrollTop = scroller.scrollHeight;
    const end = scroller.getBoundingClientRect().bottom;
    return end - document.querySelector('#view-wall .halftone').getBoundingClientRect().bottom;
  });
  expect(Math.abs(gap)).toBeLessThan(1); // under a pixel: the dots reach the very bottom
  expect((await page.locator('#view-wall .halftone').boundingBox()).height).toBeGreaterThanOrEqual(150 + 34);
});
