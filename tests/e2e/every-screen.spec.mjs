// The screens that had no room (2026-12-24): a notebook page on an iPad held upright, the Small window, the largest text,
// the line at the bottom over an open note's buttons, and Stages where the window is narrow.
import { test, expect } from '@playwright/test';
import { jot, makeProject, started } from './_helpers.mjs';

const card = (page, words) => page.locator('#view-wall .card', { hasText: words });
const boxOf = (page, what) => page.locator(what).first().boundingBox();
const biggest = (page) => page.addInitScript(() => localStorage.setItem('stkrs-text-size', '10'));
const newPage = async (page, title) => {
  await page.locator('#project-head .nb-tab', { hasText: 'Notebook' }).click();
  await page.locator('[data-new-page]').first().click();
  await page.locator('#ask-text').fill(title);
  await page.keyboard.press('Enter');
  await expect(page.locator('.sheet .title-words')).toHaveValue(title);
};

test.describe('an iPad held upright', () => {
  test.use({ viewport: { width: 820, height: 1180 }, screen: { width: 820, height: 1180 }, hasTouch: true });
  test('a page in the notebook has room to write; Routes starts at the left', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5 }));
    await page.goto('/?phone');
    await started(page);
    await makeProject(page, 'Made-up harbor film');
    await newPage(page, 'Harbor notes');
    expect((await boxOf(page, '.sheet.docked .sheet-body')).height).toBeGreaterThan(500);
    await page.locator('.tab', { hasText: 'Routes' }).click();
    expect((await boxOf(page, '#view-routes')).x).toBeLessThan(40);
  });
});

test.describe('the Small window', () => {
  test.use({ viewport: { width: 380, height: 640 } });
  test('the green box fits it, a long title shows whole, and a page keeps its shelf name clear', async ({ page }) => {
    await page.goto('/');
    await started(page);
    await page.evaluate(() => window.bwCompact(true));
    await page.locator('#jot-title').click();
    await page.locator('#jot-title').fill('A made-up title that takes two lines in the box because it is long');
    const save = await boxOf(page, '#capture .jot-save');
    expect(save.x + save.width).toBeLessThanOrEqual(380);
    expect(await page.locator('#jot-title').evaluate((el) => el.clientHeight >= el.scrollHeight - 1)).toBe(true);
    await page.locator('#capture .jot-page').click();
    await page.locator('#capture .jot-save').click();
    await card(page, 'A made-up title').first().locator('.card-open').click();
    await page.waitForTimeout(300); // the sheet slides in
    const shelf = await boxOf(page, '.sheet .shelf-btn');
    const pin = await boxOf(page, '.sheet .acts [data-act="pin"]');
    expect(pin.y > shelf.y + shelf.height || pin.x > shelf.x + shelf.width).toBe(true);
    const tops = await page.locator('.sheet .acts .act').evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1); // one row
  });
});

test('the line at the bottom moves off the buttons of a note opened under it', async ({ page }) => {
  await page.goto('/?phone');
  await jot(page, 'Made-up: opened right away');
  await expect(page.locator('#toast')).toHaveClass(/show/);
  await card(page, 'opened right away').first().locator('.card-open').click();
  await page.locator('.sheet.show .acts').waitFor();
  await expect.poll(async () => {
    const [line, acts] = await Promise.all([boxOf(page, '#toast'), boxOf(page, '.sheet .acts')]);
    return line.y + line.height <= acts.y;
  }).toBe(true);
});

test.describe('the largest text', () => {
  test('the phase names keep apart on the phone', async ({ page }) => {
    await biggest(page);
    await page.goto('/?phone');
    await jot(page, 'Made-up: big words');
    await card(page, 'big words').first().locator('.card-open').click();
    await page.locator('.sheet [data-act="phase"]').first().click();
    const names = await page.locator('.sheet .stop').evaluateAll((all) => all.map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const { left, right, top } = range.getBoundingClientRect();
      return { left, right, top: Math.round(top) };
    }));
    expect(names.length).toBeGreaterThan(4);
    for (const [i, one] of names.entries()) {
      const next = names[i + 1];
      if (next && Math.abs(next.top - one.top) < 4) expect(next.left).toBeGreaterThanOrEqual(one.right - 1);
    }
  });
  test('on the Mac the stage name stays clear of the switch', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-chrome', 'the Mac window');
    await biggest(page);
    await page.goto('/');
    await started(page);
    await makeProject(page, 'Made-up harbor film', ['What and why', 'The look']);
    const [name, tabs] = await Promise.all([boxOf(page, '#project-head .stage-line'), boxOf(page, '#project-head .nb-switch')]);
    expect(name.x >= tabs.x + tabs.width || name.y >= tabs.y + tabs.height).toBe(true); // beside it, or on a line of its own
  });
});

test.describe('a window 1100 wide', () => {
  test.use({ viewport: { width: 1100, height: 800 } });
  test('Show the stages puts the pages away to make room', async ({ page }) => {
    await page.goto('/');
    await started(page);
    await makeProject(page, 'Made-up harbor film');
    await newPage(page, 'Harbor notes');
    await expect(page.locator('#plog')).toBeHidden();
    await page.locator('.side-show-stages').click();
    await expect(page.locator('#plog')).toBeVisible();
    await expect(page.locator('.nb-side')).toBeHidden();
  });
});
