// A stage's name in the Stages column shows whole (Starky, 2026-12-21: "this button is incomplete", the left edge of
// "2026" was cut off), and the stage shown alone has no black line around it. Made-up notes only.
import { test, expect } from '@playwright/test';
import { jot, started } from './_helpers.mjs';

for (const where of ['/', '/?phone']) {
  const mac = where === '/';
  test(`${mac ? 'Mac' : 'Phone'}: a stage's name is whole in the Stages column, with no line around the one shown`, async ({ page }, info) => {
    test.skip(mac && info.project.name !== 'desktop-chrome', 'the Mac column needs a wide window');
    if (mac) await page.setViewportSize({ width: 1300, height: 860 });
    await page.goto(where);
    await started(page);
    await page.locator('[data-new-project]').click();
    await page.keyboard.type('Made-up year project');
    await page.keyboard.press('Enter');
    await jot(page, 'Made-up: a smile');
    if (!mac) await page.locator('.nb-tab[data-nb="log"]').click();
    await page.locator('.stage-col [data-stage-add]').click();
    await page.locator('#ask-text').fill('2026');
    await page.locator('.ask [data-ask="yes"]').click();
    await expect(page.locator('#toast')).toContainText('Stage started: 2026.');
    if (!mac) await page.locator('.nb-tab[data-nb="log"]').click();

    const name = page.locator('.stage-col .sc-stage.now .sc-name');
    await expect(name).toHaveText('2026');
    if (mac) { // the Mac shows one stage alone by pressing its name; the phone goes to the wall instead
      await page.locator('.stage-head [data-stage-pick=""]').click(); // All stages first
      await expect(name).toHaveAttribute('aria-pressed', 'false');
      await name.click();
      await expect(name).toHaveAttribute('aria-pressed', 'true');
    }
    // Every box around the name that cuts off what spills out must hold the whole chartreuse block.
    const cut = await name.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const out = [];
      for (let p = el.parentElement; p; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
        const r = p.getBoundingClientRect();
        if (box.left < r.left - 0.5 || box.right > r.right + 0.5) out.push(`${p.className}: ${box.left}-${box.right} in ${r.left}-${r.right}`);
      }
      return out;
    });
    expect(cut).toEqual([]);
    expect(await name.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
    await page.keyboard.press('Shift'); // a key first, so the focus below shows as keyboard focus
    await name.focus();
    // Chromium shows this focus as keyboard focus; Safari does not, and then no ring shows anyway.
    expect(await name.evaluate((el) => !el.matches(':focus-visible') || getComputedStyle(el).outlineStyle === 'none')).toBe(true);
  });
}
