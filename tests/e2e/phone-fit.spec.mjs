// The phone page always fits its screen (Starky, 2026-12-06: "the settings button is off screen partly" and "you
// shouldnt be able to scroll to the left or right"): at every text size, on a small and a usual phone, nothing
// reaches past the right edge, on the wall, in Options and in an open note.
import { test, expect } from '@playwright/test';
import { jot } from './_helpers.mjs';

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
      await jot(page, 'A note with a fairly long title to see that the card still fits');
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

// Next phase wraps onto a second line on the phone, four rings to a line, never scrolling sideways (Starky, 2026-12-08).
for (const width of [320, 390]) {
  test(`${width}px: the Next phase rings wrap, four to a line, with nothing out of sight`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/?phone');
    await jot(page, 'Made-up chef portraits');
    await page.locator('#view-wall .card', { hasText: 'Made-up chef' }).locator('.card-open').click();
    await page.locator('.sheet [data-act="phase"]').click(); // Next phase is folded to one line until pressed
    const path = page.locator('.sheet .path');
    expect(await path.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
    const tops = await page.locator('.sheet .path .stop').evaluateAll((all) => all.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(tops.slice(0, 4)).size).toBe(1);
    expect(tops[4]).toBeGreaterThan(tops[0]);
    for (const box of await page.locator('.sheet .path .stop').evaluateAll((all) => all.map((e) => e.getBoundingClientRect().right))) expect(box).toBeLessThanOrEqual(width);
  });
}

// With the keyboard up the note ends at the keyboard, but iPhone's own bar (up, down, done) floats see-through above
// it: the strip under the note stays paper, never the wall's cards showing through (Starky, 2026-12-18).
test('the strip between an open note and the keyboard is paper, not the wall', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await page.goto('/?phone');
  await jot(page, 'Made-up: a note to copy a link from');
  await jot(page, 'Made-up: a card that must stay hidden');
  await page.locator('#view-wall .card', { hasText: 'a note to copy' }).locator('.card-open').click();
  const sheet = page.locator('.sheet');
  await expect(sheet).toBeVisible();
  // What iOS does when the keyboard comes up: the note shrinks to the part of the screen left above it.
  await sheet.evaluate((e) => { e.style.setProperty('--sheet-h', '400px'); e.setAttribute('data-keys', ''); });
  const under = await page.evaluate(() => {
    const at = document.elementFromPoint(195, 460);
    return at?.closest('.sheet') ? 'sheet' : at?.className || at?.tagName;
  });
  expect(under).toBe('sheet');
});

// With the keyboard up, the line being typed at the foot of a long page stays in sight: the note scrolls itself to
// show it, so iPhone never slides the whole screen (Starky, 2026-12-20: an empty band hid the line being typed, and a
// new bullet at the foot made the page jump up and down).
test('typing at the foot of a long page keeps the line in sight above the keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await page.goto('/?phone');
  const long = Array.from({ length: 40 }, (_, i) => `Made-up line ${i + 1} of a long page`).join('\n');
  await jot(page, long, { asPage: true });
  await page.locator('#view-wall .card').first().locator('.card-open').click();
  const sheet = page.locator('.sheet');
  const words = page.locator('.sheet page-words#words');
  await expect(words).toBeVisible();
  // What iOS does when the keyboard comes up: the note shrinks to the part of the screen left above it.
  await sheet.evaluate((e) => { e.style.setProperty('--sheet-h', '400px'); e.setAttribute('data-keys', ''); });
  await words.evaluate(async (el) => { await customElements.whenDefined('page-words'); el.toEnd(); });
  await page.keyboard.press('Enter');
  await page.keyboard.type('- the newest bullet');
  await expect.poll(() => page.evaluate(() => {
    const body = document.querySelector('.sheet .sheet-body').getBoundingClientRect();
    const r = getSelection().getRangeAt(0).getClientRects()[0] ?? getSelection().getRangeAt(0).getBoundingClientRect();
    return r.bottom <= body.bottom && r.top >= body.top;
  })).toBe(true);
});

// iPhone scrolls the whole screen to show the line being typed, which carried the open note up off the top and left
// an empty band above the keyboard. While the keyboard is up the screen goes straight back to its top (Starky, 2026-12-20).
test('with the keyboard up, a scrolled screen goes back to its top so the note fills down to the keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 760 });
  // A made-up keyboard: visualViewport leaves 400px above it, as iOS reports.
  await page.addInitScript(() => {
    const fake = new EventTarget();
    Object.defineProperties(fake, { height: { value: 400 }, offsetTop: { get: () => scrollY }, width: { value: 390 } });
    Object.defineProperty(window, 'visualViewport', { value: fake });
  });
  await page.goto('/?phone');
  await jot(page, 'Made-up: a note written with the keyboard up');
  await page.locator('#view-wall .card').first().locator('.card-open').click();
  const sheet = page.locator('.sheet');
  await expect(sheet).toHaveAttribute('data-keys', '');
  const scrolled = await page.evaluate(() => {
    const tall = document.createElement('div');
    tall.style.height = '3000px';
    document.documentElement.append(tall); // room to scroll, as iOS makes under the keyboard
    scrollTo(0, 150);
    const was = scrollY;
    visualViewport.dispatchEvent(new Event('scroll'));
    return { was, now: scrollY, top: getComputedStyle(document.querySelector('.sheet')).getPropertyValue('--sheet-t') };
  });
  expect(scrolled).toEqual({ was: 150, now: 0, top: '0px' });
});
