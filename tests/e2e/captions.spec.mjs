// A CAPTION ON A PHOTO (Starky, 2026-12-07: "when you add an image to a sticker that already had other notes, allow the
// user to put a caption on it, something relating directly to it"). Made-up notes and a made-up photo only.
import { test, expect } from '@playwright/test';
import { deflateSync } from 'node:zlib';
import { watch } from './_helpers.mjs';

function madeUpPng(width, height) {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 2;
  const rows = Buffer.concat(Array.from({ length: height }, () => Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: width }, () => [20, 191, 160]).flat())])));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}
const photo = { name: 'Made Up Pier.png', mimeType: 'image/png', buffer: madeUpPng(8, 6) };

for (const where of ['/', '/?phone']) {
  test(`${where}: a photo added to a note with words is offered a caption, kept under it on the card and in the note`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await page.locator('#capture-text').fill('Made-up pier shoot');
    await page.locator('#capture .capture-go').click();
    await page.locator('.ask [data-ask="no"]').click(); // no title for this one
    const card = page.locator('#view-wall .card', { hasText: 'Made-up pier shoot' });
    await card.locator('.card-open').click();
    await page.locator('.sheet .file-pick').setInputFiles([photo]);
    const popup = page.locator('.ask');
    await expect(popup.locator('.ask-title')).toHaveText('Add a caption to this photo?');
    await expect.poll(() => popup.locator('img.ask-photo').evaluate((el) => el.naturalWidth)).toBe(8); // the photo it asks about
    await page.keyboard.type('Made-up dusk at the end of the pier');
    await page.keyboard.press('Enter'); // one line: Return keeps it
    await expect(popup).toHaveCount(0);
    await expect(page.locator('#toast')).toContainText('Caption added.');
    await expect(page.locator('.sheet .file-caption')).toHaveValue('Made-up dusk at the end of the pier');
    await expect(card.locator('.card-caption')).toHaveText('Made-up dusk at the end of the pier');
    // Changed in the note: kept as he leaves the box.
    await page.locator('.sheet .file-caption').fill('Made-up pier at dusk');
    await page.locator('.sheet .file-caption').press('Enter');
    await expect(page.locator('#toast')).toContainText('Caption kept.');
    await page.locator('.sheet [data-act="close"]').click();
    await page.reload();
    const again = page.locator('#view-wall .card', { hasText: 'Made-up pier shoot' });
    await expect(again.locator('.card-caption')).toHaveText('Made-up pier at dusk');
    // An empty box takes the caption off.
    await again.locator('.card-open').click();
    await page.locator('.sheet .file-caption').fill('');
    await page.locator('.sheet .file-caption').press('Enter');
    await expect(page.locator('#toast')).toContainText('Caption taken off.');
    await page.locator('.sheet [data-act="close"]').click();
    await expect(again.locator('.card-caption')).toHaveCount(0);
    expect(problems).toEqual([]);
  });
}

test('Not now leaves the photo without a caption, and a note of only a photo is never asked', async ({ page }) => {
  await page.goto('/');
  await page.locator('#capture-text').fill('Made-up roll notes');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  await page.locator('#view-wall .card', { hasText: 'Made-up roll notes' }).locator('.card-open').click();
  await page.locator('.sheet .file-pick').setInputFiles([photo]);
  await page.locator('.ask [data-ask="no"]').click();
  await expect(page.locator('.ask')).toHaveCount(0);
  await expect(page.locator('.sheet .file-caption')).toHaveValue(''); // still there to fill in later
  await page.locator('.sheet [data-act="close"]').click();
  await page.locator('#jot-file').setInputFiles([photo]);
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  const only = page.locator('#view-wall .card').filter({ has: page.locator('.card-title', { hasText: /^Photo$/ }) }).first();
  await only.locator('.card-open').click();
  await expect(page.locator('.sheet .note-file.is-photo')).toHaveCount(1);
  await expect(page.locator('.sheet .file-caption')).toHaveCount(0);
  await expect(page.locator('.ask')).toHaveCount(0);
});
