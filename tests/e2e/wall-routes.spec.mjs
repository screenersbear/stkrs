// ROUTES ON THE WALL (Starky, 2026-12-06): when a note has grown a page and both are on the wall, a dotted ink line
// joins them through the gaps only, with an ink dot on each card's edge, level with its shelf dot. Gaps are 8px on
// the phone and 10px on the Mac (Starky, 2026-12-07: still too much space between them). Lines are drawn again after a drag or a filter, and can't be pressed.
import { test, expect } from '@playwright/test';

async function jot(page, text) {
  await page.locator('#capture-text').fill(text);
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  await expect(page.locator('#view-wall .card', { hasText: text }).first()).toBeVisible();
}

async function grow(page, words) {
  await page.locator('#view-wall .card:not([data-grew])', { hasText: words }).locator('.card-open').click();
  await page.locator('.sheet [data-act="grow"]').click();
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('.sheet .about b')).toHaveText('A page');
  await page.locator('.sheet [data-act="close"]').click();
  await expect(page.locator('.sheet')).toHaveCount(0);
}

// Every route: its ends (in page px), the cards' rects, and whether any part of the line runs over a card.
const measure = (page) => page.evaluate(() => {
  const svg = document.querySelector('#view-wall .wall-routes');
  if (!svg) return [];
  const box = svg.getBoundingClientRect();
  const cards = [...document.querySelectorAll('#view-wall .card')].map((c) => c.getBoundingClientRect());
  return [...svg.querySelectorAll('path')].map((path) => {
    const pts = path.getAttribute('d').slice(1).split('L').map((xy) => xy.split(' ').map(Number)).map(([x, y]) => ({ x: x + box.left, y: y + box.top }));
    let over = false;
    for (let i = 1; i < pts.length; i += 1) {
      const [a, b] = [pts[i - 1], pts[i]];
      const steps = Math.max(1, Math.abs(b.x - a.x), Math.abs(b.y - a.y));
      for (let s = 0; s <= steps; s += 1) {
        const x = a.x + ((b.x - a.x) * s) / steps; const y = a.y + ((b.y - a.y) * s) / steps;
        if (cards.some((r) => x > r.left + 1 && x < r.right - 1 && y > r.top + 1 && y < r.bottom - 1)) over = true;
      }
    }
    return { first: pts[0], last: pts[pts.length - 1], over };
  });
});

const dotY = (page, locator) => locator.locator('.card-top .dot').evaluate((d) => { const r = d.getBoundingClientRect(); return (r.top + r.bottom) / 2; });

test('the phone: a note and its page side by side, joined edge to edge through the gap', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?phone');
  await jot(page, 'Tomatoes');
  await grow(page, 'Tomatoes');
  const note = page.locator('#view-wall .card:not([data-grew])', { hasText: 'Tomatoes' });
  const grown = page.locator('#view-wall .card[data-grew]');
  await expect(grown.locator('.card-foot > span').first()).toHaveText('Page · grew from a note');
  const [route] = await measure(page);
  expect(route.over).toBe(false);
  const ys = [await dotY(page, note), await dotY(page, grown)];
  expect([route.first.y, route.last.y].sort()).toEqual(expect.arrayContaining([expect.closeTo(ys[0], 0), expect.closeTo(ys[1], 0)]));
  await expect(page.locator('.wall-routes circle')).toHaveCount(2);
  await expect(page.locator('.wall-routes')).toHaveCSS('pointer-events', 'none');
  await expect(page.locator('.cards').first()).toHaveCSS('column-gap', '8px');
  await expect(page.locator('.wall-routes path')).toHaveCSS('stroke-dasharray', '1px, 5px');
});

test('the phone: one under the other and far apart, never over a card', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?phone');
  for (let i = 0; i < 9; i += 1) await jot(page, `Made-up filler ${i} for the routes`);
  await jot(page, 'Route me');
  await grow(page, 'Route me');
  await grow(page, 'Made-up filler 0');
  const routes = await measure(page);
  expect(routes).toHaveLength(2);
  for (const r of routes) expect(r.over).toBe(false);
});

test('the Mac: 10px gaps, and the lines are drawn again after a filter and a drag', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await expect(page.locator('#view-wall .card').first()).toBeVisible();
  await expect(page.locator('.cards').first()).toHaveCSS('column-gap', '10px');
  await grow(page, 'Portrait series');
  expect(await measure(page)).toEqual([expect.objectContaining({ over: false })]);
  // Show only that shelf: both cards stay, and so does the line.
  await page.locator('.side-shelves [data-filter="Shoots & looks"]').click();
  expect(await measure(page)).toEqual([expect.objectContaining({ over: false })]);
  await page.locator('.side-shelves [data-filter="Shoots & looks"]').click();
  // Search for words only the other cards have: the note and page leave, and so does the line.
  await page.locator('#search-btn').click();
  await page.locator('#find-text').fill('gaffer');
  await expect(page.locator('#view-wall .wall-routes')).toHaveCount(0);
  await page.locator('#find-text').fill('');
  await expect(page.locator('#view-wall .wall-routes path')).toHaveCount(1);
  // Move the page with the keyboard: the line follows it.
  const before = await measure(page);
  const grown = page.locator('#view-wall .card[data-grew] .card-open');
  await grown.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect.poll(async () => JSON.stringify((await measure(page))[0]?.last)).not.toBe(JSON.stringify(before[0].last));
  expect((await measure(page))[0].over).toBe(false);
});
