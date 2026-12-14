// ONE FAMILY OF BUTTONS (handoff 19, mockup 13-buttons). Every screen and popup is opened on both looks, and every
// pressable thing on it is checked: no pill-shaped button (a long box with fully round ends), no underlined action
// (underlined words only ever go to another page or note: an <a>), and every "Not now" / "Cancel" looks the same,
// beside a main action of the same height. Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot, jotTitled } from './_helpers.mjs';

// Every visible pressable thing that breaks the family, described so a failure says which one.
function misfits(page) {
  return page.evaluate(() => {
    const bad = [];
    const name = (el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40)}"`;
    const underlined = (el) => [el, ...el.querySelectorAll('*')].some((n) => getComputedStyle(n).textDecorationLine.includes('underline') && n.textContent.trim());
    for (const el of document.querySelectorAll('button, summary, [role="button"], a')) {
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height || getComputedStyle(el).visibility === 'hidden') continue;
      const css = getComputedStyle(el);
      const drawn = css.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(css.borderTopWidth) > 0;
      const round = parseFloat(css.borderTopLeftRadius) >= box.height / 2 - 1;
      if (drawn && round && box.width > box.height * 1.25) bad.push(`pill: ${name(el)}`);
      if (el.tagName !== 'A' && !el.classList.contains('b-link') && underlined(el)) bad.push(`underlined action: ${name(el)}`);
    }
    return bad;
  });
}
// How each way out looks, so they can be compared.
function waysOut(page) {
  return page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /^(Not now|Cancel)$/.test(b.textContent.trim()) && b.getBoundingClientRect().height)
    .map((b) => { const c = getComputedStyle(b); return { bg: c.backgroundColor, border: `${c.borderTopWidth} ${c.borderTopColor}`, r: c.borderTopLeftRadius, h: b.getBoundingClientRect().height, w: c.fontWeight, u: c.textDecorationLine }; }));
}
const SECOND = { bg: 'rgb(250, 250, 247)', border: '1px rgb(49, 61, 69)', r: '8px', w: '700', u: 'none' };

for (const where of ['/', '/?phone']) {
  const mac = where === '/';
  test(`${mac ? 'Mac' : 'Phone'}: every screen and popup keeps to the six kinds of button`, async ({ page, baseURL }, info) => {
    test.skip(mac && info.project.name !== 'desktop-chrome', 'the Mac look needs a wide window');
    test.setTimeout(90000);
    const problems = watch(page, new URL(baseURL).origin);
    if (mac) await page.setViewportSize({ width: 1300, height: 860 });
    const seen = [];
    const out = [];
    const check = async (screen) => {
      await page.mouse.move(1, 1); // at rest: no hover
      for (const m of await misfits(page)) seen.push(`${screen}: ${m}`);
      out.push(...(await waysOut(page)).map((w) => ({ screen, ...w })));
    };
    await page.goto(where);
    await jot(page, 'Made-up loose note');
    await check('wall');
    await page.locator('#settings-btn').click();
    await check('options');
    await page.locator('.sheet [data-act="how"]').click();
    await check('how it works');
    await page.locator('.sheet [data-act="close"]').first().click();
    await page.locator('.tab', { hasText: 'Routes' }).click();
    await check('routes');
    await page.locator('.tab', { hasText: 'Wall' }).click();

    // A note: open, Move, Archive.
    await page.locator('#view-wall .card', { hasText: 'Made-up loose note' }).locator('.card-open').click();
    await check('a note');
    await page.locator('.sheet .acts [data-act="move"]').click();
    await check('move');
    await page.locator('.sheet .acts [data-act="move"]').click();
    await page.locator('.sheet [data-act="archive"]').click();
    await check('archive popup');
    await page.locator('.ask [data-ask="no"]').click();
    await page.locator('.sheet [data-act="close"]').click();

    // A project: New stage, the Stages column, settings, a page with its phase ask and the stage offer.
    await page.locator('[data-new-project]').click();
    await page.keyboard.type('Made-up family');
    await page.keyboard.press('Enter');
    await check('project wall');
    if (!mac) await page.locator('.nb-tab[data-nb="log"]').click();
    await page.locator('.stage-col [data-stage-add]').click();
    await check('new stage popup');
    await page.locator('#ask-text').fill('Casting');
    await page.locator('.ask [data-ask="yes"]').click();
    await check('stages column');
    if (!mac) await page.locator('.nb-tab[data-nb="wall"]').click();
    await page.locator('[data-proj="settings"]').click();
    await check('project settings');
    await page.locator('[data-set="no"]').click();
    await jotTitled(page, 'Made-up idea page', 'Made-up words', { asPage: true });
    await page.locator('#view-wall .card', { hasText: 'Made-up idea page' }).locator('.card-open').click();
    await check('a page');
    await page.locator('.sheet .tring [data-act="phase"]').click();
    await page.locator('.sheet [data-became="shoot"]').click();
    await check('phase ask');
    await page.locator('.sheet [data-phase-new]').click();
    await expect(page.locator('.sheet .stage-offer')).toBeVisible();
    await check('stage offer');

    expect(seen).toEqual([]);
    expect(out.length).toBeGreaterThanOrEqual(4); // New stage, Archive, settings, the stage offer
    for (const w of out) expect({ bg: w.bg, border: w.border, r: w.r, w: w.w, u: w.u }, w.screen).toEqual(SECOND);
    const hs = out.map((w) => w.h);
    expect(Math.max(...hs) - Math.min(...hs), JSON.stringify(out.map((w) => `${w.screen} ${w.h}`))).toBeLessThanOrEqual(1); // one height everywhere (a popup's scale may round)
    expect(problems).toEqual([]);
  });
}

test('Phone: the New stage popup as drawn: Start stage as the main action, Not now beside it at the same height', async ({ page }) => {
  await page.goto('/?phone');
  await page.locator('[data-new-project]').click();
  await page.keyboard.type('Made-up drawn');
  await page.keyboard.press('Enter');
  await page.locator('.nb-tab[data-nb="log"]').click();
  await page.locator('.stage-col [data-stage-add]').click();
  const yes = await page.locator('.ask [data-ask="yes"]').boundingBox();
  const no = await page.locator('.ask [data-ask="no"]').boundingBox();
  expect(Math.abs(yes.y - no.y)).toBeLessThanOrEqual(1);
  expect(Math.round(yes.height)).toBe(Math.round(no.height));
  expect(yes.height).toBeGreaterThanOrEqual(48);
  expect(yes.width).toBeGreaterThan(no.width); // the main one takes the spare width
  const main = await page.locator('.ask [data-ask="yes"]').evaluate((b) => { const c = getComputedStyle(b); return [c.backgroundColor, c.borderTopLeftRadius, c.fontWeight]; });
  expect(main).toEqual(['rgb(226, 230, 0)', '8px', '700']);
});
