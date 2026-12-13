// THE REAL JOBS, start to finish: jot on the Mac, grow it, say what it became, see the route; jot on the phone and
// watch it go up to (a stand-in for) GitHub; the Mac's scraps come down to the phone. GitHub is faked in the browser,
// so no test ever reaches the real one.
import { test, expect } from '@playwright/test';
import { pairLink } from '../../ui/logic/pair.mjs';
import { watch } from './_helpers.mjs';

const KEY = `github_pat_${'A'.repeat(70)}`;
const REPO = 'screenersbear/rounds-data';
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');

test('on the Mac: jot, open, became a video, archive it saying where it went, see the route', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await page.locator('#capture-text').fill('Chef portraits at the market\nbefore the stalls open');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  const card = page.locator('#view-wall .card', { hasText: 'Chef portraits at the market' });
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute('data-shelf', 'Shoots & looks');
  await expect(card.locator('.card-body')).toHaveText('before the stalls open');
  await card.click();
  await page.locator('.sheet [data-act="phase"]').click(); // Next phase is folded to one line until pressed
  await page.locator('[data-became="video"]').click();
  await expect(page.locator('[data-became="video"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#became-note')).toHaveCount(0); // picking a phase only marks it (Starky, 2026-12-07)
  await expect(page.locator('.sheet [data-act="moved"]')).toHaveCount(0); // no Done: Archive is the one way to close
  await page.locator('.sheet [data-act="archive"]').click();
  await expect(page.locator('.ask [data-choice="video"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.ask [data-choice="post"]').click();
  await page.locator('#ask-text').fill('reel cut, Dec');
  await page.locator('#ask-text').press('Enter');
  await expect(page.locator('#toast')).toContainText('Archived.');
  await expect(card).toHaveCount(0);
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
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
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
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  await expect(page.locator('#view-wall .card', { hasText: 'Only here for now' })).toBeVisible();
  await page.reload();
  await expect(page.locator('#view-wall .card', { hasText: 'Only here for now' })).toBeVisible();
  expect(calls).toBe(0);
});

test('Checklist on the jot line: every line, the first too, has its ring and becomes a thing to tick', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  const list = page.locator('#capture .jot-list');
  await expect(list).toHaveAttribute('aria-pressed', 'false');
  await list.click();
  await expect(list).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#capture-text')).toHaveAttribute('placeholder', 'One thing per line');
  await expect(page.locator('#capture-text')).toHaveValue('○ '); // the first line has its ring at once
  await expect(page.locator('#capture-text')).toBeFocused();
  await page.locator('#capture-text').pressSequentially('Rooftop kit');
  await page.locator('#capture-text').press('Enter');
  await page.locator('#capture-text').pressSequentially('haze');
  await page.locator('#capture-text').press('Enter');
  await page.locator('#capture-text').pressSequentially('sandbags');
  await expect(page.locator('#capture-text')).toHaveValue('○ Rooftop kit\n○ haze\n○ sandbags');
  await page.locator('#capture-text').press('ControlOrMeta+Enter');
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  const row = page.locator('#view-wall .card', { hasText: 'Rooftop kit' });
  await expect(row.locator('.card-title')).toHaveText('Checklist');
  await expect(row.locator('.card-foot > span').first()).toHaveText('0 of 3 done');
  await expect(row.locator('.card-items .item')).toHaveCount(3);
  await expect(list).toHaveAttribute('aria-pressed', 'false');
  await row.locator('.card-open').click();
  await expect(page.locator('.sheet .tick')).toHaveCount(3);
  expect(problems).toEqual([]);
});

test('dots: pressing a checklist on the wall opens it and ticks nothing; it ticks open, a scrap pins and moves, and the rings follow', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  const pick = page.locator('#side [data-filter]'); // the phone's rings, or the Mac's shelf list under the logo
  const total = async () => Number((await pick.first().getAttribute('aria-label')).match(/of (\d+) loose/)[1]);
  await expect(pick).toHaveCount(7);
  const before = await total();
  await page.locator('#capture-text').fill('Smoke machine list\n- [ ] fluid\n- [ ] fan');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  const row = page.locator('#view-wall .card', { hasText: 'Smoke machine list' });
  await expect(row.locator('.card-foot > span').first()).toHaveText('0 of 2 done');
  await expect.poll(total).toBe(before + 1);
  await expect(row.locator('.card-items button, .card-items [data-tick]')).toHaveCount(0);
  await row.locator('.card-items .item', { hasText: 'fan' }).click();
  await expect(page.locator('.sheet')).toBeVisible();
  await expect(row.locator('.card-foot > span').first()).toHaveText('0 of 2 done');
  await page.locator('.sheet .checklist li', { has: page.locator('textarea:text-is("fan")') }).locator('.tick').click();
  await expect(row.locator('.card-foot > span').first()).toHaveText('1 of 2 done');
  await expect(row.locator('.card-items .item', { hasText: 'fan' })).toHaveCount(0); // done: it leaves the card
  const fluid = page.locator('.sheet .checklist li', { has: page.locator('textarea:text-is("fluid")') }).locator('.tick');
  await fluid.click();
  await expect(fluid).toHaveAttribute('aria-pressed', 'true');
  await expect(row.locator('.card-foot > span').first()).toHaveText('2 of 2 done');
  await page.locator('[data-act="pin"]').click();
  await expect(row.locator('.card-top .hair')).toHaveCount(1);
  await expect(page.locator('.card-group[aria-label="Loose"] .card').first()).toContainText('Smoke machine list'); // pinned ones lead
  await page.locator('.acts [data-act="move"]').click();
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
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  const card = page.locator('#view-wall .card', { hasText: 'Looks for the zine' });
  await expect(card.locator('.card-points li')).toHaveText(['fog', 'neon', 'wet street']);
  await expect(card.locator('.card-foot > span').first()).toHaveText('3 points');
  await expect(card.locator('.card-items .item')).toHaveCount(0);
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
  await expect(page.locator('#view-wall .wall-note')).toHaveCount(0); // no line about it: the shelf pressed again shows all
  const shown = page.locator('#view-wall .card');
  expect(await shown.count()).toBeLessThan(all);
  for (const s of await shown.evaluateAll((els) => els.map((e) => e.dataset.shelf))) expect(s).toBe(shelf);
  await expect(page.locator('#view-wall .cards').first()).toHaveCSS('grid-template-columns', /^\S+ \S+ \S+/);
  await page.locator('.side .shelf-pick').first().click();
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
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  const card = page.locator('#view-wall .card', { hasText: 'Lens bag' });
  await expect(card.locator('.card-foot > span').first()).toHaveText('0 of 2 done'); // Lens bag is a thing to tick too
  await card.locator('.card-open').click();
  const add = page.locator('.sheet .item-words[data-add]');
  await expect(add).not.toBeFocused(); // a checklist opens at its top with nothing picked (Starky, 2026-12-09)
  await add.click();
  await page.keyboard.type('85mm');
  await page.keyboard.press('Enter');
  await expect(page.locator('.sheet .item-words[data-line]')).toHaveCount(3);
  await expect(add).toBeFocused();
  const second = page.locator('.sheet .item-words[data-line]').nth(1);
  await second.click();
  await second.press('End');
  await page.keyboard.type(' prime');
  await expect(card.locator('.card-items .item').nth(1)).toContainText('35mm prime', { timeout: 5000 });
  await second.press('Enter');
  await expect(page.locator('.sheet .item-words[data-line]')).toHaveCount(4);
  await expect(page.locator('.sheet .item-words[data-line]').nth(2)).toBeFocused();
  await page.keyboard.press('Backspace');
  await expect(page.locator('.sheet .item-words[data-line]')).toHaveCount(3);
  await expect(card.locator('.card-foot > span').first()).toHaveText('0 of 3 done');
  await page.locator('[data-act="close"]').click();
  expect(problems).toEqual([]);
});

test('a line opens with the cursor at the end of its words', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await page.locator('#capture-text').fill('Rooftop at dusk');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  await page.locator('#view-wall .card', { hasText: 'Rooftop at dusk' }).locator('.card-open').click();
  await expect(page.locator('.sheet #words')).toBeFocused();
  await page.keyboard.type(', after the rain');
  await page.locator('[data-act="close"]').click();
  await expect(page.locator('#view-wall .card', { hasText: 'Rooftop at dusk, after the rain' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('the Mac: the old app icon sits where the rings were; a narrow window brings the rings back', async ({ page }, info) => {
  test.skip(info.project.name === 'iphone', 'the phone keeps its row of rings');
  await page.goto('/');
  const logo = page.locator('#side .side-logo svg');
  await expect(logo).toBeVisible();
  await expect(logo.locator('rect')).toHaveAttribute('fill', '#E2E600');
  await expect(page.locator('#side .ring-pick')).toHaveCount(0);
  await expect(page.locator('#side .shelf-pick')).toHaveCount(7);
  await page.setViewportSize({ width: 800, height: 700 });
  await expect(page.locator('#side .phone-rings .ring-pick')).toHaveCount(7);
  await expect(logo).toHaveCount(0);
});

test('the rings: one per shelf, a ring shows only its shelf and again shows all; the halftone sits below the words', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await expect(page.locator('#view-wall .card').first()).toBeVisible();
  const all = await page.locator('#view-wall .card').count();
  // The Mac shows the logo where the rings were, so its shelf list picks; the phone's row of rings still does.
  const ring = page.locator('#side [data-filter="Clients & calls"]:visible');
  await expect(ring).toHaveAttribute('aria-label', /^Clients and calls, \d+ of \d+ loose$/);
  await ring.click();
  await expect(ring).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#view-wall .wall-note')).toHaveCount(0);
  expect(await page.locator('#view-wall .card').count()).toBeLessThan(all);
  await ring.click();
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

test('how it works: opens from Options, says what each thing does, and Got it closes it', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await expect(page.locator('.sheet')).toHaveCount(0); // the tests' browser never gets it by itself
  await page.locator('#settings-btn').click();
  await page.locator('[data-act="how"]').click();
  const how = page.locator('.sheet[aria-label="How it works"]');
  await expect(how.locator('.how-list b')).toHaveText(['Jot', 'Title and shelf', 'The dot', 'Tick', 'Order', 'Attach', 'Archive', 'Grow', 'Log', 'Projects', 'Notebook', 'Stages', 'Project updates', 'Next phase', 'Rings']);
  await expect(page.locator('.sheet[aria-label="Options"]')).toHaveCount(0);
  await how.locator('.text-btn', { hasText: 'Got it' }).click();
  await expect(page.locator('.sheet')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('stkrs-how-seen'))).toBe('1');
  expect(problems).toEqual([]);
});

test('Pin: white while loose, the jot bar\'s green once pinned, never dark after a press', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await page.locator('#capture-text').fill('Window light test');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  await page.locator('#view-wall .card', { hasText: 'Window light test' }).locator('.card-open').click();
  const pin = page.locator('.sheet [data-act="pin"]');
  const bar = await page.locator('.jot').evaluate((el) => getComputedStyle(el).backgroundColor);
  await page.mouse.move(0, 0);
  await expect(pin).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await pin.click();
  await expect(pin).toHaveAttribute('data-on', 'true');
  await page.mouse.move(0, 0);
  await expect(pin).toHaveCSS('background-color', bar);
  await pin.click();
  await expect(pin).toHaveAttribute('data-on', 'false');
  await page.mouse.move(0, 0);
  await expect(pin).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  expect(problems).toEqual([]);
});

test('the empty jot bar: a thick block that blinks, gone while there are words, back once kept', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  const block = page.locator('#capture .block');
  const box = page.locator('#capture-text');
  await expect(box).not.toHaveAttribute('placeholder', /loose/);
  await expect(block).toBeVisible();
  await expect(block).toHaveCSS('animation-name', 'blink');
  const size = await block.boundingBox();
  expect(size.width).toBeGreaterThanOrEqual(10);
  expect(size.height).toBeGreaterThanOrEqual(20);
  await box.fill('Haze test at the pier');
  await expect(block).toBeHidden();
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  await expect(page.locator('#view-wall .card', { hasText: 'Haze test at the pier' })).toBeVisible();
  await expect(box).toHaveValue('');
  await expect(block).toBeVisible();
  await page.locator('#capture .jot-list').click(); // the Checklist hint takes its place
  await expect(block).toBeHidden();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#capture .jot-list').click();
  await expect(block).toHaveCSS('animation-name', 'none');
  expect(problems).toEqual([]);
});

test('a fresh phone install pulls every note down from the Mac, readable names and all, and shows them as they come', async ({ page, baseURL }) => {
  test.setTimeout(60_000);
  const problems = watch(page, new URL(baseURL).origin);
  const N = 1123;
  const id = (i) => `20261101-${String(100000 + i).slice(-6)}-mac${String.fromCharCode(97 + (i % 26))}`;
  const file = (i) => `---\nid: ${id(i)}\nmade: 2026-11-01T10:00:00.000Z\nchanged: 2026-11-01T10:00:00.000Z\nkind: note\nshelf: Ideas\nsorted_by: app\nfrom: mac\n---\nMac note number ${i}`;
  const tree = Array.from({ length: N }, (_, i) => ({ path: `stkrs/scraps/${i % 2 ? 'mac note ' : ''}${id(i)}.md`, sha: `b${i}`, type: 'blob' }));
  let inFlight = 0;
  let most = 0;
  await page.route('https://api.github.com/**', async (route) => {
    const url = route.request().url();
    if (url.includes('/git/trees/main')) return route.fulfill({ status: 200, contentType: 'application/json', headers: { etag: '"t1"' }, body: JSON.stringify({ tree }) });
    const m = /\/git\/blobs\/b(\d+)/.exec(url);
    if (m) {
      inFlight += 1; most = Math.max(most, inFlight);
      await new Promise((r) => setTimeout(r, 20)); // a little like the network
      inFlight -= 1;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: b64(file(Number(m[1]))) }) });
    }
    return route.fulfill({ status: 404, body: '{}' });
  });
  const link = pairLink({ key: KEY, repo: REPO, site: `${baseURL}/?phone` });
  await page.goto(link.replace(`${baseURL}`, ''));
  await expect(page.locator('#view-wall .card').first()).toBeVisible({ timeout: 10_000 }); // the first ones show before the last arrive
  await expect.poll(() => page.evaluate(() => document.querySelectorAll('#view-wall .card').length), { timeout: 40_000 }).toBeGreaterThanOrEqual(Math.min(N, 300));
  await expect(page.locator('.side, .phone-rings').first()).toBeVisible();
  await expect.poll(() => page.locator('#view-wall').evaluate(() => document.body.innerText.includes('Mac note number 1122')), { timeout: 40_000 }).toBe(true);
  expect(most).toBeGreaterThan(1); // several at a time, not one by one
  expect(problems).toEqual([]);
});
