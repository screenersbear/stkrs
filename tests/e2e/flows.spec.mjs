// THE REAL JOBS, start to finish: jot on the Mac, grow it, say what it became, see the route; jot on the phone and
// watch it go up to (a stand-in for) GitHub; the Mac's scraps come down to the phone. GitHub is faked in the browser,
// so no test ever reaches the real one.
import { test, expect } from '@playwright/test';
import { pairLink } from '../../ui/logic/pair.mjs';
import { readScrap } from '../../ui/logic/scrap-format.mjs';
import { watch } from './_helpers.mjs';

const KEY = `github_pat_${'A'.repeat(70)}`;
const REPO = 'screenersbear/rounds-data';
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');

test('on the Mac: jot, open, became a video, check off, see the route', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await page.locator('#capture-text').fill('Chef portraits at the market\nbefore the stalls open');
  await page.locator('#capture .capture-go').click();
  const card = page.locator('#view-wall .card', { hasText: 'Chef portraits at the market' });
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute('data-shelf', 'Shoots & looks');
  await expect(card.locator('.card-body')).toHaveText('before the stalls open');
  await card.click();
  await page.locator('[data-became="video"]').click();
  await expect(page.locator('[data-became="video"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#became-note')).toBeFocused(); // picking a phase asks where it lives now
  await page.locator('#became-note').fill('reel cut, Dec');
  await page.locator('#became-note').press('Enter');
  await expect(page.locator('#toast')).toContainText('Kept where it lives now.');
  await page.locator('[data-act="moved"]').click();
  await page.locator('.tab[data-view="routes"]').click();
  await expect(page.locator('#view-routes')).toContainText('Chef portraits at the market');
  expect(problems).toEqual([]);
});

test('on the phone: a scrap goes up by itself, and the Mac\'s come down', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  const sent = [];
  const fromMac = '---\nid: 20261202-130000-macc\nmade: 2026-12-02T13:00:00.000Z\nchanged: 2026-12-02T13:00:00.000Z\nkind: note\nshelf: Video\nsorted_by: app\nfrom: mac\n---\nReel cut from the Mac';
  await page.route('https://api.github.com/**', async (route) => {
    const req = route.request();
    const url = req.url();
    expect(req.headers().authorization).toBe(`Bearer ${KEY}`);
    if (req.method() === 'PUT') {
      sent.push(JSON.parse(req.postData()));
      return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ content: { sha: `s${sent.length}` } }) });
    }
    if (url.includes('/git/trees/main')) {
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { etag: '"t1"' },
        body: JSON.stringify({ tree: [{ path: 'stkrs/scraps/20261202-130000-macc.md', sha: 'mac1', type: 'blob' }] }) });
    }
    if (url.includes('/git/blobs/mac1')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: b64(fromMac) }) });
    return route.fulfill({ status: 404, body: '{}' });
  });
  const link = pairLink({ key: KEY, repo: REPO, site: `${baseURL}/?phone` });
  await page.goto(link.replace(`${baseURL}`, ''));
  await expect(page.locator('#view-wall .card', { hasText: 'Reel cut from the Mac' })).toBeVisible({ timeout: 10_000 });
  await page.locator('#capture-text').fill('Rooftop shoot at dusk');
  await page.locator('#capture .capture-go').click();
  await expect(page.locator('#view-wall .card', { hasText: 'Rooftop shoot at dusk' })).toBeVisible();
  await expect.poll(() => sent.length, { timeout: 10_000 }).toBeGreaterThan(0);
  const body = Buffer.from(sent[0].content, 'base64').toString('utf8');
  expect(body).toContain('Rooftop shoot at dusk');
  expect(body).toContain('from: phone');
  expect(problems).toEqual([]);
});

test('on the phone, unpaired: scraps stay on the phone and nothing is sent', async ({ page }) => {
  let calls = 0;
  await page.route('https://api.github.com/**', (route) => { calls += 1; return route.abort(); });
  await page.goto('/?phone');
  await page.locator('#capture-text').fill('Only here for now');
  await page.locator('#capture .capture-go').click();
  await expect(page.locator('#view-wall .card', { hasText: 'Only here for now' })).toBeVisible();
  await page.reload();
  await expect(page.locator('#view-wall .card', { hasText: 'Only here for now' })).toBeVisible();
  expect(calls).toBe(0);
});

test('Checklist on the jot line: the first line is the title, the rest become things to tick', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  const list = page.locator('#capture .jot-list');
  await expect(list).toHaveAttribute('aria-pressed', 'false');
  await list.click();
  await expect(list).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#capture-text')).toHaveAttribute('placeholder', 'A title, then one thing per line');
  await page.locator('#capture-text').pressSequentially('Rooftop kit');
  await page.locator('#capture-text').press('Enter');
  await page.locator('#capture-text').pressSequentially('haze');
  await page.locator('#capture-text').press('Enter');
  await page.locator('#capture-text').pressSequentially('sandbags');
  await expect(page.locator('#capture-text')).toHaveValue('Rooftop kit\n○ haze\n○ sandbags');
  await page.locator('#capture-text').press('ControlOrMeta+Enter');
  const row = page.locator('#view-wall .card', { hasText: 'Rooftop kit' });
  await expect(row.locator('.card-foot > span').first()).toHaveText('0 of 2 done');
  await expect(row.locator('.tick')).toHaveCount(2);
  await expect(list).toHaveAttribute('aria-pressed', 'false');
  await row.locator('.card-open').click();
  await expect(page.locator('.sheet .tick')).toHaveCount(2);
  expect(problems).toEqual([]);
});

test('dots: a checklist ticks on the wall and open, a scrap pins and moves, and the rings follow', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  const total = async () => Number((await page.locator('.ring-pick').first().getAttribute('aria-label')).match(/of (\d+) loose/)[1]);
  await expect(page.locator('.ring-pick')).toHaveCount(7);
  const before = await total();
  await page.locator('#capture-text').fill('Smoke machine list\n- [ ] fluid\n- [ ] fan');
  await page.locator('#capture .capture-go').click();
  const row = page.locator('#view-wall .card', { hasText: 'Smoke machine list' });
  await expect(row.locator('.card-foot > span').first()).toHaveText('0 of 2 done');
  await expect.poll(total).toBe(before + 1);
  await row.locator('.tick', { hasText: 'fan' }).click();
  await expect(row.locator('.card-foot > span').first()).toHaveText('1 of 2 done');
  await expect(row.locator('.tick', { hasText: 'fan' })).toHaveCount(0); // done: it leaves the card
  await expect(page.locator('.sheet')).toHaveCount(0);
  await row.locator('.card-open').click();
  const fluid = page.locator('.sheet .checklist li', { has: page.locator('input[value="fluid"]') }).locator('.tick');
  await fluid.click();
  await expect(fluid).toHaveAttribute('aria-pressed', 'true');
  await expect(row.locator('.card-foot > span').first()).toHaveText('2 of 2 done');
  await page.locator('[data-act="pin"]').click();
  await expect(row.locator('.card-top .hair')).toHaveCount(1);
  await expect(page.locator('.card-group[aria-label="Pinned"] .card', { hasText: 'Smoke machine list' })).toHaveCount(1);
  await page.locator('[data-act="move"]').click();
  await page.locator('.sheet [data-shelf="Video"]').click();
  await expect(page.locator('.sheet-head .sh')).toHaveText('Video');
  await expect(row).toHaveAttribute('data-shelf', 'Video');
  await page.locator('[data-act="close"]').click();
  await page.locator('#settings-btn').click();
  await expect(page.locator('.options')).toContainText('How to read a dot');
  await expect(page.locator('.options .key')).toContainText('points');
  expect(problems).toEqual([]);
});

test('points: bullets make points; the big dot changes the kind, and the words stay', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await page.locator('#capture-text').fill('Looks for the zine\n- fog\n- neon\n- wet street');
  await page.locator('#capture .capture-go').click();
  const card = page.locator('#view-wall .card', { hasText: 'Looks for the zine' });
  await expect(card.locator('.card-points li')).toHaveText(['fog', 'neon', 'wet street']);
  await expect(card.locator('.card-foot > span').first()).toHaveText('3 points');
  await expect(card.locator('.tick')).toHaveCount(0);
  await card.locator('.card-open').click();
  await expect(page.locator('.sheet .about b')).toHaveText('Points');
  await page.locator('.sheet .big-dot').click();
  await expect(page.locator('.sheet .big-dot')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.kind-picks .pick')).toHaveText(['A line', 'Points', 'A checklist', 'A page']);
  await expect(page.locator('.kind-picks [data-kind="points"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.kind-picks [data-kind="list"]').click();
  await expect(page.locator('.sheet .about b')).toHaveText('A checklist');
  await expect(page.locator('.sheet .checklist .tick')).toHaveCount(3);
  await expect(card.locator('.card-foot > span').first()).toHaveText('0 of 3 done');
  await page.locator('.sheet .big-dot').click();
  await page.locator('.kind-picks [data-kind="points"]').click();
  await expect(card.locator('.card-points li')).toHaveText(['fog', 'neon', 'wet street']);
  await page.locator('[data-act="close"]').click();
  expect(problems).toEqual([]);
});

test('the Mac: a shelf shows only its cards, and pressing it again shows them all', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.goto('/');
  await expect(page.locator('#view-wall .card').first()).toBeVisible();
  const all = await page.locator('#view-wall .card').count();
  const pick = page.locator('.side .shelf-pick').first();
  const shelf = await pick.getAttribute('data-filter');
  await pick.click();
  await expect(page.locator('.side .shelf-pick').first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#view-wall .wall-note')).toContainText(`Only ${shelf}.`);
  const shown = page.locator('#view-wall .card');
  expect(await shown.count()).toBeLessThan(all);
  for (const s of await shown.evaluateAll((els) => els.map((e) => e.dataset.shelf))) expect(s).toBe(shelf);
  await expect(page.locator('#view-wall .cards').first()).toHaveCSS('grid-template-columns', /^\S+ \S+ \S+/);
  await page.locator('.side .shelf-pick').first().click();
  await expect(page.locator('#view-wall .card')).toHaveCount(all);
  await page.locator('.side .shelf-pick').first().click();
  await page.locator('#view-wall [data-filter=""]').click();
  await expect(page.locator('#view-wall .card')).toHaveCount(all);
  expect(problems).toEqual([]);
});

test('a checklist is typed straight into: a card opens ready, Return adds an item, Backspace takes one away', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await page.locator('#capture .jot-list').click();
  await page.locator('#capture-text').pressSequentially('Lens bag');
  await page.locator('#capture-text').press('Enter');
  await page.locator('#capture-text').pressSequentially('35mm');
  await page.locator('#capture-text').press('ControlOrMeta+Enter');
  const card = page.locator('#view-wall .card', { hasText: 'Lens bag' });
  await expect(card.locator('.card-foot > span').first()).toHaveText('0 of 1 done');
  await card.locator('.card-open').click();
  const add = page.locator('.sheet .item-words[data-add]');
  await expect(add).toBeFocused();
  await page.keyboard.type('85mm');
  await page.keyboard.press('Enter');
  await expect(page.locator('.sheet .item-words[data-line]')).toHaveCount(2);
  await expect(add).toBeFocused();
  const first = page.locator('.sheet .item-words[data-line]').first();
  await first.click();
  await first.press('End');
  await page.keyboard.type(' prime');
  await expect(card.locator('.tick').first()).toContainText('35mm prime', { timeout: 5000 });
  await first.press('Enter');
  await expect(page.locator('.sheet .item-words[data-line]')).toHaveCount(3);
  await expect(page.locator('.sheet .item-words[data-line]').nth(1)).toBeFocused();
  await page.keyboard.press('Backspace');
  await expect(page.locator('.sheet .item-words[data-line]')).toHaveCount(2);
  await expect(card.locator('.card-foot > span').first()).toHaveText('0 of 2 done');
  await page.locator('[data-act="close"]').click();
  expect(problems).toEqual([]);
});

test('a line opens with the cursor at the end of its words', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await page.locator('#capture-text').fill('Rooftop at dusk');
  await page.locator('#capture .capture-go').click();
  await page.locator('#view-wall .card', { hasText: 'Rooftop at dusk' }).locator('.card-open').click();
  await expect(page.locator('.sheet #words')).toBeFocused();
  await page.keyboard.type(', after the rain');
  await page.locator('[data-act="close"]').click();
  await expect(page.locator('#view-wall .card', { hasText: 'Rooftop at dusk, after the rain' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('a whole Keep folder comes in: over 6 MB of notes, with pictures and .html copies beside them', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  const before = await page.locator('#view-wall .card').count();
  const words = 'a long note about the light on the river at dawn '.repeat(400);
  const note = (i) => ({ name: `Note ${i}.json`, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({
    title: `Keep note ${i}`, textContent: words, createdTimestampUsec: 1700000000000000 + i * 1000000, userEditedTimestampUsec: 1700000000000000 + i * 1000000 })) });
  const files = [...Array.from({ length: 400 }, (_, i) => note(i)),
    { name: 'Note 1.html', mimeType: 'text/html', buffer: Buffer.from('<p>copy</p>') },
    { name: 'photo.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(2048) }];
  await page.locator('#settings-btn').click();
  await page.locator('#keep-files').setInputFiles(files);
  await expect(page.locator('#toast')).toContainText('Brought in 400 from Keep', { timeout: 30_000 });
  await page.locator('.sheet [data-act="close"]').first().click();
  await expect(page.locator('#view-wall .card')).toHaveCount(before + 400);
  expect(problems).toEqual([]);
});

test('the rings: one per shelf, a ring shows only its shelf and again shows all; the halftone sits below the words', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await expect(page.locator('#view-wall .card').first()).toBeVisible();
  const all = await page.locator('#view-wall .card').count();
  const ring = page.locator('.ring-pick[data-filter="Clients & calls"]');
  await expect(ring).toHaveAttribute('aria-label', /^Clients and calls, \d+ of \d+ loose$/);
  await ring.click();
  await expect(ring).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#view-wall .wall-note')).toContainText('Only Clients & calls.');
  expect(await page.locator('#view-wall .card').count()).toBeLessThan(all);
  await page.locator('.ring-pick[data-filter="Clients & calls"]').click();
  await expect(page.locator('#view-wall .card')).toHaveCount(all);
  const halftone = page.locator('.halftone:visible');
  await expect(halftone).toHaveCount(1);
  await expect(halftone).toHaveAttribute('aria-hidden', 'true');
  const key = await page.locator('#view-wall .key').boundingBox();
  const tone = await halftone.boundingBox();
  if (await page.locator('html.phone').count()) expect(tone.y).toBeGreaterThanOrEqual(key.y + key.height);
  await expect(page.locator('.tab[aria-current="page"] span')).toHaveCSS('background-color', 'rgb(226, 230, 0)');
  await expect(page.locator('#capture')).toHaveCSS('background-color', 'rgb(226, 230, 0)');
  expect(problems).toEqual([]);
});

const looseOrder = (page) => page.evaluate(() => document.querySelector('#view-wall [data-group="loose"]').order.map((c) => c.dataset.id));

test('drag with the mouse: a card moves, the others make room, and the order is still there after a reload', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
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

const longPage = () => `# Manifesto\n${Array.from({ length: 230 }, (_, i) => `${i % 25 === 0 ? `## Part ${i / 25 + 1}\n` : ''}Line ${i}: photographs should feel like *moments* from **stories** already unfolding.`).join('\n')}\n\n- [ ] send it`;

test('a 2,000-word page: from the Mac to the phone and back with every word the same, under a name he can read', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  const text = longPage();
  expect(text.split(/\s+/).length).toBeGreaterThan(2000);
  const file = `---\nid: 20261205-090000-pgpg\nmade: 2026-12-05T09:00:00.000Z\nchanged: 2026-12-05T09:00:00.000Z\nkind: page\nshelf: "Writing: long"\nsorted_by: you\nfrom: mac\n---\n${text}\n`;
  const sent = [];
  await page.route('https://api.github.com/**', async (route) => {
    const req = route.request();
    const url = req.url();
    if (req.method() === 'PUT') {
      sent.push({ url, body: JSON.parse(req.postData()) });
      return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ content: { sha: `s${sent.length}` } }) });
    }
    if (url.includes('/git/trees/main')) {
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { etag: '"t1"' },
        body: JSON.stringify({ tree: [{ path: 'stkrs/scraps/Manifesto 20261205-090000-pgpg.md', sha: 'pg1', type: 'blob' }] }) });
    }
    if (url.includes('/git/blobs/pg1')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: b64(file) }) });
    return route.fulfill({ status: 404, body: '{}' });
  });
  await page.goto(pairLink({ key: KEY, repo: REPO, site: `${baseURL}/?phone` }).replace(`${baseURL}`, ''));
  const card = page.locator('#view-wall .card', { hasText: 'Manifesto' });
  await expect(card).toBeVisible({ timeout: 10_000 });
  await expect(card).toHaveAttribute('data-shelf', 'Writing: long');
  await card.locator('.card-open').click();
  await expect(page.locator('.sheet .page-read h3').first()).toHaveText('Part 1');
  await page.locator('[data-act="read"]').click();
  const words = page.locator('.sheet #words');
  await expect(words).toHaveValue(text);
  // The words grow with the page: the sheet scrolls, never a little box inside it.
  expect(await words.evaluate((el) => el.scrollHeight <= el.clientHeight + 2)).toBe(true);
  await words.press('ControlOrMeta+End');
  await words.pressSequentially(' and more');
  await expect.poll(() => sent.length, { timeout: 10_000 }).toBeGreaterThan(0);
  const last = sent.at(-1);
  expect(last.url).toContain('/contents/stkrs/scraps/Manifesto%2020261205-090000-pgpg.md');
  const back = readScrap(Buffer.from(last.body.content, 'base64').toString('utf8'));
  expect(back.text).toBe(text.replace(/send it$/, 'send it and more'));
  expect(back).toMatchObject({ id: '20261205-090000-pgpg', kind: 'page', shelf: 'Writing: long', sortedBy: 'you', from: 'mac' });
  expect(problems).toEqual([]);
});

test('every kind grows into a page, and the writing tools type plain markdown', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  const kinds = [['Grow line test', 'Grow line test'], ['Grow points test\n- fog\n- neon', 'Grow points test\n- fog\n- neon']];
  for (const [jot, text] of kinds) {
    await page.locator('#capture-text').fill(jot);
    await page.locator('#capture .capture-go').click();
    await page.locator('#view-wall .card', { hasText: text.split('\n')[0] }).locator('.card-open').click();
    await page.locator('[data-act="grow"]').click();
    await expect(page.locator('.sheet .about b')).toHaveText('A page');
    await expect(page.locator('.sheet #words')).toHaveValue(text);
    await page.locator('[data-act="close"]').click();
  }
  await page.locator('#capture .jot-list').click();
  await page.locator('#capture-text').fill('Grow checklist test\n○ tape');
  await page.locator('#capture .capture-go').click();
  await page.locator('#view-wall .card', { hasText: 'Grow checklist test' }).locator('.card-open').click();
  await page.locator('[data-act="grow"]').click();
  const words = page.locator('.sheet #words');
  await expect(words).toHaveValue('Grow checklist test\n- [ ] tape');
  await words.evaluate((el) => el.setSelectionRange(el.value.length, el.value.length));
  await page.locator('.write-tool[data-tool="heading"]').click();
  await expect(words).toHaveValue('Grow checklist test\n## tape');
  await page.locator('.write-tool[data-tool="checkbox"]').click();
  await expect(words).toHaveValue('Grow checklist test\n- [ ] tape');
  await words.evaluate((el) => el.setSelectionRange(0, 4));
  await page.locator('.write-tool[data-tool="bold"]').click();
  await page.locator('.write-tool[data-tool="italic"]').click();
  await expect(words).toHaveValue('***Grow*** checklist test\n- [ ] tape');
  await expect(words).toBeFocused();
  expect(problems).toEqual([]);
});

test('ticked items fold away: under the list in a closed "done" group, off the card, and they come back', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await page.locator('#capture-text').fill('Gaffer kit\n- [ ] tape\n- [ ] clamps\n- [ ] sandbags');
  await page.locator('#capture .capture-go').click();
  const card = page.locator('#view-wall .card', { hasText: 'Gaffer kit' });
  await card.locator('.card-open').click();
  const sheet = page.locator('.sheet');
  await sheet.locator('.checklist li', { has: page.locator('input[value="clamps"]') }).locator('.tick').click();
  const group = sheet.locator('details.ticked');
  await expect(group.locator('summary')).toHaveText('1 done');
  await expect(group).not.toHaveAttribute('open', '');
  await expect(sheet.locator('input[value="clamps"]')).toBeHidden();
  await expect(sheet.locator('.items > .checklist .item-words[data-line]')).toHaveCount(2);
  await expect(card.locator('.tick')).toHaveCount(2);
  await expect(card.locator('.card-foot > span').first()).toHaveText('1 of 3 done');
  await group.locator('summary').click();
  await expect(sheet.locator('input[value="clamps"]')).toBeVisible();
  await sheet.locator('.checklist li', { has: page.locator('input[value="tape"]') }).locator('.tick').click();
  await expect(group.locator('summary')).toHaveText('2 done');
  await expect(sheet.locator('details.ticked')).toHaveAttribute('open', ''); // stays open as he left it
  await sheet.locator('details.ticked li', { has: page.locator('input[value="clamps"]') }).locator('.tick').click();
  await expect(sheet.locator('.items > .checklist input[value="clamps"]')).toBeVisible();
  await expect(card.locator('.card-foot > span').first()).toHaveText('1 of 3 done');
  await page.locator('[data-act="close"]').click();
  expect(problems).toEqual([]);
});

test('how it works: opens from Options, says what each thing does, and Got it closes it', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await expect(page.locator('.sheet')).toHaveCount(0); // the tests' browser never gets it by itself
  await page.locator('#settings-btn').click();
  await page.locator('[data-act="how"]').click();
  const how = page.locator('.sheet[aria-label="How it works"]');
  await expect(how.locator('.how-list b')).toHaveText(['Jot', 'The big dot', 'Tick', 'Move', 'Grow', 'Next phase', 'Rings']);
  await expect(page.locator('.sheet[aria-label="Options"]')).toHaveCount(0);
  await how.locator('.text-btn', { hasText: 'Got it' }).click();
  await expect(page.locator('.sheet')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('stkrs-how-seen'))).toBe('1');
  expect(problems).toEqual([]);
});
