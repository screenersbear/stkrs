// BULLETS IN A REGULAR NOTE (Starky, 2026-12-27: "bullet point should be there for regular notes"). In an open note and
// in the green box, Bullet marks only the lines he wants, Return carries it on, and it stays a note. Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot, started } from './_helpers.mjs';

const card = (page, words) => page.locator('#view-wall .card', { hasText: words }).first();
// What was kept: the note opened again shows the words as its file holds them.
const reopened = async (page, words) => {
  await card(page, words).locator('.card-open').click();
  return page.locator('.sheet #words').evaluate((el) => el.value);
};
const shut = (page) => page.locator('.sheet [data-act="close"]').first().click();

for (const where of ['/', '/?phone']) {
  const look = where === '/' ? 'Mac' : 'Phone';

  test(`${look}: Bullet in an open note marks the line he is on, Return carries on, and it stays a note`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await started(page);
    await jot(page, 'Made-up call\nShe wants it moody\nand quiet');
    await card(page, 'Made-up call').locator('.card-open').click();
    const words = page.locator('.sheet #words');
    const bullet = page.locator('.sheet [data-tool]');
    await expect(bullet).toHaveCount(1);
    await expect(bullet).toHaveAttribute('aria-label', 'Bullet');
    await words.evaluate((el) => el.toEnd()); // on the phone a note opens with no keyboard up
    await page.keyboard.press('Enter');
    await bullet.click();
    await expect(words).toBeFocused();
    await page.keyboard.type('fog');
    await page.keyboard.press('Enter');
    await page.keyboard.type('gels');
    await expect(words.locator('.ln[data-kind="bullet"]')).toHaveText(['fog', 'gels']);
    expect(await words.innerText()).not.toContain('- ');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter'); // an empty bullet ends the list
    await page.keyboard.type('Call back Friday');
    await expect(page.locator('.sheet .about b')).toHaveText('A line');
    await page.keyboard.press('Shift+ArrowUp');
    await bullet.click(); // the picked lines, both of them
    await expect(words.locator('.ln[data-kind="bullet"]')).toHaveCount(3);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('End');
    await bullet.click(); // pressed again on a marked line: plain once more
    await expect(words.locator('.ln[data-kind="bullet"]')).toHaveCount(2);
    await shut(page);
    await expect(card(page, 'Made-up call')).toContainText('• fog');
    await expect(card(page, 'Made-up call')).toContainText('She wants it moody');
    expect(await reopened(page, 'Made-up call')).toBe('Made-up call\nShe wants it moody\nand quiet\n- fog\n- gels\nCall back Friday');
    expect(problems).toEqual([]);
  });

  test(`${look}: Bullet in the green box, and it is kept as a plain note's bullets`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await started(page);
    await page.locator('#jot-title').click();
    const box = page.locator('#capture-text');
    const ring = page.locator('#capture .jot-bullet');
    await box.click();
    await page.keyboard.type('Bring for Sunday');
    await page.keyboard.press('Enter');
    await expect(ring).toBeVisible();
    await ring.click();
    await expect(box).toBeFocused();
    await page.keyboard.type('fog');
    await page.keyboard.press('Enter');
    await page.keyboard.type('gels');
    await expect(box).toHaveValue('Bring for Sunday\n• fog\n• gels');
    await page.locator('#capture .jot-page').click();
    await expect(ring).toBeHidden(); // a page has its own row of tools
    await expect(box).toHaveValue('Bring for Sunday\n- fog\n- gels');
    await page.locator('#capture .jot-page').click(); // back to a note
    await expect(box).toHaveValue('Bring for Sunday\n• fog\n• gels');
    const [a, b] = [await ring.boundingBox(), await page.locator('#capture .jot-attach').boundingBox()];
    expect(a.x + a.width).toBeLessThanOrEqual(b.x); // clear of the paperclip
    expect(Math.abs(a.y - b.y)).toBeLessThan(1);
    await page.locator('#capture .jot-save').click();
    expect(await reopened(page, 'Bring for Sunday')).toBe('Bring for Sunday\n- fog\n- gels');
    expect(problems).toEqual([]);
  });
}
