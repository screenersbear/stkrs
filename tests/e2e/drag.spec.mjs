// MOVING NOTES BY DRAGGING: mouse, a held touch, and the arrow keys; the order survives a reload.
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

const looseOrder = (page) => page.evaluate(() => document.querySelector('#view-wall [data-group="loose"]').order.map((c) => c.dataset.id));

test('drag with the mouse: a card moves, the others make room, and the order is still there after a reload', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  const saves = { busy: 0, last: 0 };
  const isSave = (r) => r.url().endsWith('/api/save');
  page.on('request', (r) => { if (isSave(r)) { saves.busy += 1; saves.last = Date.now(); } });
  for (const done of ['requestfinished', 'requestfailed']) page.on(done, (r) => { if (isSave(r)) { saves.busy -= 1; saves.last = Date.now(); } });
  await page.goto('/');
  await expect(page.locator('#view-wall [data-group="loose"] .card').first()).toBeVisible();
  const before = await looseOrder(page);
  const last = page.locator(`#view-wall .card[data-id="${before.at(-1)}"]`);
  const first = page.locator(`#view-wall .card[data-id="${before[0]}"]`);
  await last.scrollIntoViewIfNeeded();
  const from = await last.boundingBox();
  await page.mouse.move(from.x + 30, from.y + 10);
  await page.mouse.down();
  await page.mouse.move(from.x + 34, from.y + 14);
  await expect(page.locator('.card-ghost')).toHaveCount(1);
  await first.scrollIntoViewIfNeeded();
  const to = await first.boundingBox();
  await page.mouse.move(to.x + 20, to.y + 12, { steps: 8 });
  // Let the others finish sliding, then a last small move where it is, as a hand would, before letting go.
  await page.waitForTimeout(300);
  await page.mouse.move(to.x + 22, to.y + 14);
  await page.mouse.up();
  await expect(page.locator('.card-ghost')).toHaveCount(0);
  await expect(page.locator('.sheet')).toHaveCount(0);
  await expect.poll(() => looseOrder(page)).toEqual([before.at(-1), ...before.slice(0, -1)]);
  // Every card's new place is saved before the reload: no save in flight, and none for a moment.
  await expect.poll(() => saves.busy === 0 && Date.now() - saves.last > 400, { timeout: 8000 }).toBe(true);
  await page.reload();
  await expect(page.locator('#view-wall [data-group="loose"] .card').first()).toBeVisible();
  expect(await looseOrder(page)).toEqual([before.at(-1), ...before.slice(0, -1)]);
  expect(problems).toEqual([]);
});

test('drag by touch: a quick swipe scrolls, a press held a quarter second lifts the card', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await expect(page.locator('#view-wall [data-group="loose"] .card').first()).toBeVisible();
  const before = await looseOrder(page);
  const touch = (type, id, x, y) => page.evaluate(([t, i, px, py]) => {
    const card = document.querySelector(`#view-wall .card[data-id="${i}"]`);
    const target = t === 'pointerdown' ? card : window;
    target.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerType: 'touch', clientX: px, clientY: py, button: 0, isPrimary: true }));
  }, [type, id, x, y]);
  const second = await page.locator(`#view-wall .card[data-id="${before[1]}"]`).boundingBox();
  const top = await page.locator(`#view-wall .card[data-id="${before[0]}"]`).boundingBox();
  // A swipe that moves at once is a scroll: nothing lifts.
  await touch('pointerdown', before[1], second.x + 20, second.y + 10);
  await touch('pointermove', before[1], second.x + 20, second.y + 40);
  await page.waitForTimeout(350);
  await expect(page.locator('.card-ghost')).toHaveCount(0);
  await touch('pointerup', before[1], second.x + 20, second.y + 40);
  // Held still for a quarter second: it lifts, and follows the finger to the top.
  await touch('pointerdown', before[1], second.x + 20, second.y + 10);
  await page.waitForTimeout(350);
  await expect(page.locator('.card-ghost')).toHaveCount(1);
  await touch('pointermove', before[1], top.x + 20, top.y + 10);
  await touch('pointerup', before[1], top.x + 20, top.y + 10);
  await expect.poll(() => looseOrder(page)).toEqual([before[1], before[0], ...before.slice(2)]);
  expect(problems).toEqual([]);
});

test('the arrow keys move a focused card one place, and the focus stays on it', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await expect(page.locator('#view-wall [data-group="loose"] .card').first()).toBeVisible();
  const before = await looseOrder(page);
  await page.locator(`#view-wall .card[data-id="${before[2]}"] .card-open`).focus();
  await page.keyboard.press('ArrowUp');
  await expect.poll(() => looseOrder(page)).toEqual([before[0], before[2], before[1], ...before.slice(3)]);
  await expect(page.locator(`#view-wall .card[data-id="${before[2]}"] .card-open`)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => looseOrder(page)).toEqual(before);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => looseOrder(page)).toEqual([before[2], before[0], before[1], ...before.slice(3)]);
  await expect(page.locator('.sheet')).toHaveCount(0);
  expect(problems).toEqual([]);
});
