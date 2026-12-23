// PRESS AND HOLD ON THE WALL (Starky, 2026-12-16: "allow press and hold on a folder or sticker to let you select it and
// see options like changing its color deleting or archiving from the wall"). Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot, skipStages } from './_helpers.mjs';

// Holds the mouse (or finger) still on the middle of a card for longer than the hold, then lets go.
async function hold(page, card) {
  await card.hover(); // in view, and the pointer over its middle
  await page.mouse.down();
  await page.waitForTimeout(800);
  await page.mouse.up();
}
const cardOf = (page, words) => page.locator('#view-wall .card:not(.folder)', { hasText: words }); // a folder shows its stickers' words too

for (const where of ['/', '/?phone']) {
  const mac = where === '/';
  test(`${mac ? 'Mac' : 'Phone'}: holding a sticker picks it out and its options change its color, archive it and delete it`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await jot(page, 'Made-up hold one');
    await jot(page, 'Made-up hold two');
    const one = cardOf(page, 'Made-up hold one');

    await hold(page, one);
    const menu = page.locator('.hold-menu');
    await expect(menu).toBeVisible();
    await expect(menu.locator('.ask-title')).toHaveText('Made-up hold one');
    await expect(one).toHaveClass(/held/); // picked out
    await expect(page.locator('.sheet')).toHaveCount(0); // the hold did not open the note
    await expect(menu).not.toContainText('Colour'); // American spelling (Starky, 2026-12-16)

    await menu.locator('[data-hold-color="rose"]').click();
    await expect(page.locator('#toast')).toContainText('Rose color.');
    await expect(menu).toHaveCount(0);
    await expect(one).toHaveAttribute('style', /--wash: #F9D3D8/);

    await hold(page, one); // Not now leaves it as it was
    await page.locator('.hold-menu [data-hold="no"]').click();
    await expect(page.locator('.hold-menu')).toHaveCount(0);
    await expect(one).not.toHaveClass(/held/);
    await one.locator('.card-open').click(); // and a plain press still opens it
    await expect(page.locator('.sheet.note')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.sheet.note')).toHaveCount(0);

    await hold(page, one);
    await page.locator('.hold-menu [data-hold="archive"]').click();
    await expect(page.locator('.ask-title')).toHaveText('Archive this note?');
    await page.locator('.ask .ask-yes').click();
    await expect(page.locator('#toast')).toContainText('Archived.');
    await expect(cardOf(page, 'Made-up hold one')).toHaveCount(0);

    const two = cardOf(page, 'Made-up hold two');
    if (mac) await two.click({ button: 'right' }); // a right-click opens the same options on the Mac
    else await hold(page, two);
    await page.locator('.hold-menu [data-hold="delete"]').click();
    await expect(page.locator('.ask-title')).toHaveText('Delete this note?');
    await page.locator('.ask button', { hasText: 'Not now' }).click(); // asks first: nothing goes
    await expect(two).toHaveCount(1);
    await hold(page, two);
    await page.locator('.hold-menu [data-hold="delete"]').click();
    await page.locator('.ask .ask-yes').click();
    await expect(page.locator('#toast')).toContainText('Thrown away.');
    await expect(cardOf(page, 'Made-up hold two')).toHaveCount(0);
    await page.reload();
    await expect(cardOf(page, 'Made-up hold two')).toHaveCount(0); // gone for good
    expect(problems).toEqual([]);
  });

  test(`${mac ? 'Mac' : 'Phone'}: holding a folder recolors it, renames it, and Delete can keep its stickers on the main wall`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await page.locator('#view-wall [data-new-project]').click();
    await page.keyboard.type('Made-up hold folder');
    await page.keyboard.press('Enter');
    await skipStages(page);
    await jot(page, 'Made-up inside the folder');
    await page.locator('[data-proj="back"]').click();
    const folder = page.locator('#view-wall .folder[data-project]', { hasText: 'Made-up hold folder' });
    await expect(cardOf(page, 'Made-up inside the folder')).toHaveCount(0); // in the folder, not on the main wall

    await hold(page, folder);
    const menu = page.locator('.hold-menu');
    await expect(menu.locator('.hold-cap')).toHaveText('Project');
    await expect(menu).toContainText('1 on its wall');
    await expect(menu.locator('[data-hold="pin"]')).toHaveCount(0);
    await expect(page.locator('#project-head')).toBeHidden(); // the hold did not open the project
    await menu.locator('[data-hold-color="peach"]').click();
    await expect(page.locator('#toast')).toContainText('Peach wall.');
    await expect(folder).toHaveAttribute('style', /--wall: #FBE9DD/);

    await hold(page, folder);
    await page.locator('.hold-menu [data-hold="rename"]').click(); // 2026-12-21
    await expect(page.locator('.ask-title')).toHaveText('Rename project');
    await expect(page.locator('#ask-text')).toHaveValue('Made-up hold folder');
    await page.locator('#ask-text').fill('Made-up renamed folder');
    await page.keyboard.press('Enter');
    const renamed = page.locator('#view-wall .folder[data-project]', { hasText: 'Made-up renamed folder' });
    await expect(renamed).toHaveCount(1);

    await hold(page, renamed);
    await page.locator('.hold-menu [data-hold="delete"]').click();
    await expect(page.locator('.ask-title')).toHaveText('Delete Made-up renamed folder?');
    await page.locator('.ask [data-ask-pick="keep"]').click();
    await expect(renamed).toHaveCount(0);
    await expect(cardOf(page, 'Made-up inside the folder')).toHaveCount(1); // no note lost
    expect(problems).toEqual([]);
  });
}

// A real finger (Chromium's touch events, so not on WebKit): the options rise under the finger that held, and letting
// go must not press the button that is there now (seen 2026-12-16: it pressed Archive). A short tap still opens.
test('Phone: letting go of a held finger presses nothing in the options, and a tap still opens the note', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'touch events are sent through Chromium');
  await page.goto('/?phone');
  await jot(page, 'Made-up finger hold');
  const card = cardOf(page, 'Made-up finger hold');
  await card.scrollIntoViewIfNeeded();
  const box = await card.boundingBox();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const at = [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at });
  await page.waitForTimeout(900);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(400);
  await expect(page.locator('.hold-menu')).toBeVisible();
  await expect(page.locator('.ask-title', { hasText: 'Archive' })).toHaveCount(0);
  await expect(page.locator('.sheet')).toHaveCount(0);
  await page.locator('.hold-menu [data-hold="no"]').click();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('.sheet.note')).toBeVisible();
});

// MOVE FROM THE WALL (Starky, 2026-12-21: "right clicking a sticker should give the option to move it as well").
for (const where of ['/', '/?phone']) {
  const mac = where === '/';
  test(`${mac ? 'Mac' : 'Phone'}: Move in a sticker's options shows its Move choices, and the note closes once it is moved`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await jot(page, 'Made-up move me');
    const card = cardOf(page, 'Made-up move me');
    if (mac) await card.click({ button: 'right' });
    else await hold(page, card);
    await page.locator('.hold-menu [data-hold="move"]').click();
    await expect(page.locator('.hold-menu')).toHaveCount(0);
    await expect(page.locator('.sheet.note .move-panel')).toBeVisible(); // straight to the choices
    await page.locator('.move-panel [data-shelf="Clients & calls"]').click();
    await expect(page.locator('#toast')).toContainText('Moved to Clients & calls.');
    await expect(page.locator('.sheet.note')).toHaveCount(0); // back on the wall
    await card.locator('.card-open').click(); // a plain open: no Move choices, and the shelf is kept
    await expect(page.locator('.sheet.note .shelf-btn')).toContainText('Clients');
    await expect(page.locator('.sheet.note .move-panel')).toHaveCount(0);
    expect(problems).toEqual([]);
  });
}
