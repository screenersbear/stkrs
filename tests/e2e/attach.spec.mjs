// PHOTOS AND FILES ON A NOTE (Starky, 2026-12-06: "add the ability to add a photo or other file to a message and do
// that at the creation step and with editing later"). Made-up files only.
import { test, expect } from '@playwright/test';
import { deflateSync } from 'node:zlib';
import { watch } from './_helpers.mjs';

// A made-up 8x6 photo (a plain violet PNG, built here), and a made-up text file.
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
  const rows = Buffer.concat(Array.from({ length: height }, () => Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: width }, () => [107, 63, 217]).flat())])));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}
const PNG = madeUpPng(8, 6);
const photo = { name: 'Made Up Photo.png', mimeType: 'image/png', buffer: PNG };
const sheet = { name: 'call sheet.txt', mimeType: 'text/plain', buffer: Buffer.from('Made-up call sheet\n') };

for (const where of ['/', '/?phone']) {
  test(`${where}: a photo picked on the jot bar goes on the new note's card and into the open note`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await page.locator('#jot-file').setInputFiles([photo, sheet]);
    await expect(page.locator('#jot-picked .picked')).toHaveText(['Made Up Photo.png×', 'call sheet.txt×']);
    await page.locator('#jot-picked [data-unpick="1"]').click(); // changed his mind about the text file
    await expect(page.locator('#jot-picked .picked')).toHaveCount(1);
    await page.locator('#capture-text').fill('Made-up light test');
    await page.locator('#capture .capture-go').click();
    await page.locator('.ask [data-ask="no"]').click(); // no title for this one
    await expect(page.locator('#jot-picked .picked')).toHaveCount(0);
    const card = page.locator('#view-wall .card', { hasText: 'Made-up light test' });
    const img = card.locator('img.card-photo');
    await expect(img).toHaveAttribute('data-file', /^\d{8}-\d{6}-[a-z0-9]{4}-1-made-up-photo\.jpg$/);
    await expect.poll(() => img.evaluate((el) => el.naturalWidth)).toBe(8); // made a JPEG, its size kept
    await card.locator('.card-open').click();
    await expect.poll(() => page.locator('.sheet .note-file.is-photo img').evaluate((el) => el.naturalWidth)).toBe(8);
    await page.locator('.sheet [data-act="close"]').click();
    await page.reload(); // kept: on the Mac in the folder, on the phone in its own storage
    await expect.poll(() => page.locator('#view-wall .card', { hasText: 'Made-up light test' }).locator('img.card-photo').evaluate((el) => el.naturalWidth)).toBe(8);
    expect(problems).toEqual([]);
  });

  test(`${where}: Attach in an open note adds a file; Remove takes it off and Undo puts it back`, async ({ page }) => {
    await page.goto(where);
    await page.locator('#capture-text').fill('Made-up shoot plan');
    await page.locator('#capture .capture-go').click();
    await page.locator('.ask [data-ask="no"]').click(); // no title for this one
    await page.locator('#view-wall .card', { hasText: 'Made-up shoot plan' }).locator('.card-open').click();
    await expect(page.locator('.sheet [data-act="attach"]')).toHaveAttribute('aria-label', 'Attach');
    await page.locator('.sheet .file-pick').setInputFiles([sheet]);
    await expect(page.locator('#toast')).toContainText('Added to the note.');
    const link = page.locator('.sheet .note-file .file-open');
    await expect(link).toHaveText('call-sheet.txt');
    await expect(link).toHaveAttribute('href', /.+/);
    await expect(page.locator('#view-wall .card', { hasText: 'Made-up shoot plan' }).locator('.card-files')).toHaveText('call-sheet.txt');
    await page.locator('.sheet [data-act="unfile"]').click();
    await expect(page.locator('.sheet .note-file')).toHaveCount(0);
    await page.locator('#toast .toast-act', { hasText: 'Undo' }).click();
    await expect(page.locator('.sheet .note-file')).toHaveCount(1);
  });
}

test('a note of only a photo is kept, and called Photo', async ({ page }) => {
  await page.goto('/');
  await page.locator('#jot-file').setInputFiles([photo]);
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  await expect(page.locator('#view-wall .card .card-open', { hasText: /^Photo$/ })).toHaveCount(1);
});

// "i added just an image to a sticker and it had all this empty space in it" (Starky, 2026-12-07): opened, a note of
// only a photo shows the photo close under a small box for words, on the phone and the Mac.
for (const where of ['/?phone', '/']) {
  test(`opened at ${where}: a note of only a photo has no big empty space above the photo`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(where);
    await page.locator('#jot-file').setInputFiles([photo]);
    await page.locator('#capture .capture-go').click();
    await page.locator('.ask [data-ask="no"]').click(); // no title for this one
    await page.locator('#view-wall .card .card-open', { hasText: /^Photo$/ }).click();
    const words = await page.locator('.sheet #words').boundingBox();
    const shown = await page.locator('.sheet .note-files').boundingBox();
    expect(words.height).toBeLessThanOrEqual(160);
    expect(shown.y - (words.y + words.height)).toBeLessThanOrEqual(40);
    // Writing under a photo still has room as the words grow.
    await page.locator('.sheet #words').fill('one\ntwo\nthree\nfour\nfive\nsix\nseven\neight\nnine');
    const grown = await page.locator('.sheet #words').boundingBox();
    expect(grown.height).toBeGreaterThan(words.height);
  });
}

test('nothing typed and nothing picked: nothing is kept', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#view-wall .card').first()).toBeVisible(); // the wall has drawn before counting
  const before = await page.locator('#view-wall .card').count();
  await page.locator('#capture .capture-go').click();
  await expect(page.locator('.ask')).toHaveCount(0); // nothing to keep, so no title is asked for
  await expect(page.locator('#view-wall .card')).toHaveCount(before);
});

test('the engine gives a file only with the app\'s key, and only a stored name', async ({ request }) => {
  const res = await request.get('/api/file?name=20261206-191000-abcd-1-x.jpg');
  expect(res.status()).toBe(404); // the demo engine has no key; the real one checks it (tests/unit/engine.test.mjs)
  const bad = await request.get('/api/file?name=..%2F..%2Fetc%2Fpasswd');
  expect(bad.status()).toBe(404);
});
