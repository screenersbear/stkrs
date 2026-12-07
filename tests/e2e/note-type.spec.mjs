// TYPE THAT FOLLOWS THE NOTE (Starky, 2026-12-06): a short plain note is set big on the wall, a long one stays at the
// normal size, and a big title never runs past its card: one long word steps down a size until it fits.
import { test, expect } from '@playwright/test';

async function jot(page, text) {
  await page.locator('#capture-text').fill(text);
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  await expect(page.locator('.card-open', { hasText: text.slice(0, 20) }).first()).toBeVisible();
}

const titleOf = (page, words) => page.locator('.card-title', { has: page.locator('.card-open', { hasText: words }) }).first();
const px = async (locator) => parseFloat(await locator.evaluate((el) => getComputedStyle(el).fontSize));
const fits = (locator) => locator.locator('.card-open').evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= el.closest('.card').getBoundingClientRect().right);

test('the phone: one word, one line and a long note, side by side', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?phone');
  await jot(page, 'A long plain note that runs on well past sixty letters, so it keeps the normal size');
  await jot(page, 'Gaffer tape and a reflector');
  await jot(page, 'Go');
  const long = titleOf(page, 'A long plain note');
  const line = titleOf(page, 'Gaffer tape');
  const one = titleOf(page, 'Go');
  await expect(long).not.toHaveAttribute('data-size');
  await expect(one).toHaveAttribute('data-size', 'xl');
  await expect(one).toHaveCSS('font-weight', '700');
  const [a, b, c] = [await px(long), await px(line), await px(one)];
  expect(b).toBeGreaterThan(a);
  expect(c).toBeGreaterThan(b);
  expect(c / a).toBeCloseTo(1.9, 1);
  for (const t of [long, line, one]) expect(await fits(t)).toBe(true);
});

test('the phone: a long single word steps down until it fits its card', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?phone');
  await jot(page, 'Photojournalistically');
  const title = titleOf(page, 'Photojournalistically');
  await expect(title).toHaveAttribute('data-want', 'l');
  expect(await title.getAttribute('data-size')).not.toBe('l');
  expect(await fits(title)).toBe(true);
});

test('a checklist keeps the normal title however short', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?phone');
  await page.locator('.jot-list').click();
  await page.locator('#capture-text').fill('Tape');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  await expect(page.locator('.card')).toHaveCount(1);
  await expect(page.locator('.card-title').first()).not.toHaveAttribute('data-size');
});

test('the Mac sets a big title about 15% bigger than the phone', async ({ browser }) => {
  const sizes = [];
  for (const where of ['/?phone', '/']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.goto(where);
    await page.evaluate(() => document.documentElement.style.setProperty('--plus', '0px'));
    await jot(page, 'Renew insurance before the 15th');
    const title = titleOf(page, 'Renew insurance');
    await expect(title).toHaveAttribute('data-want', 'l');
    sizes.push(await px(title));
    await page.close();
  }
  expect(sizes[1] / sizes[0]).toBeCloseTo(1.15, 1);
});
