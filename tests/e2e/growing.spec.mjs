// A NOTE GROWING, PIECE BY PIECE (the December 2026 audit). Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot, jotTitled, makeProject, addStage, openMove, press, showLog, started } from './_helpers.mjs';

const card = (page, words) => page.locator('#view-wall .card', { hasText: words });
const open = async (page, words) => { await card(page, words).locator('.card-open').click(); await page.locator('.sheet .acts').first().waitFor(); };
const kind = async (page, to) => { await page.locator('.sheet [data-act="kind"]').click(); await page.locator(`.sheet [data-kind="${to}"]`).click(); };
const pick = async (page, what) => { await page.locator('.sheet [data-act="phase"]').click(); await page.locator(`.sheet [data-became="${what}"]`).click(); };
// The open note's words, as they are kept (written as they look since 2026-12-27: ui/components/page-words.js).
const valueOf = (page) => page.locator('.sheet #words').evaluate((el) => el.value);
const mac = (info) => test.skip(info.project.name !== 'desktop-chrome', 'the Mac look');

for (const where of ['/', '/?phone']) {
  const look = where === '/' ? 'Mac' : 'Phone';

  test(`${look}: a titled note made a checklist shows every line; Undo, and a line has no marks`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await jotTitled(page, 'Gear for Marisol', 'fog machine\ngels\nclamps');
    await open(page, 'Gear for Marisol');
    await kind(page, 'list');
    await expect(page.locator('.sheet .item-words[data-line]')).toHaveCount(3);
    await expect(page.locator('.sheet .item-words').first()).toHaveValue('fog machine');
    await page.locator('#toast .toast-act', { hasText: 'Undo' }).click();
    await expect.poll(() => valueOf(page)).toBe('fog machine\ngels\nclamps');
    await kind(page, 'list');
    await kind(page, 'note');
    await expect.poll(() => valueOf(page)).toBe('fog machine\ngels\nclamps');
    expect(problems).toEqual([]);
  });

  test(`${look}: a list pasted into a checklist, and Return in the middle of an item`, async ({ page }) => {
    await page.goto(where);
    await jotTitled(page, 'Kit', 'tape');
    await open(page, 'Kit');
    await kind(page, 'list');
    await page.locator('.sheet .item-words[data-add]').click();
    await page.evaluate(() => { const data = new DataTransfer(); data.setData('text/plain', '• haze\n• gels and clamps'); document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })); });
    const items = page.locator('.sheet .item-words[data-line]');
    await expect(items).toHaveCount(3);
    await items.nth(2).evaluate((el) => { el.focus(); el.setSelectionRange(4, 4); });
    await page.keyboard.press('Enter');
    await expect(items).toHaveCount(4);
    await expect(items.nth(2)).toHaveValue('gels');
    await expect(items.nth(3)).toHaveValue('and clamps');
  });

  test(`${look}: a page keeps a second phase in itself, and an update lands under it`, async ({ page }) => {
    await page.goto(where);
    await jotTitled(page, 'Made-up harbor', 'Some writing', { asPage: true });
    await open(page, 'Made-up harbor');
    await pick(page, 'shoot');
    await page.locator('.sheet [data-phase-keep]').click();
    await pick(page, 'video');
    await page.locator('.sheet [data-phase-keep]').click();
    await expect(page.locator('.sheet .trail .tstop.now')).toContainText('Video');
    await showLog(page);
    await page.locator('#log-words').fill('Made-up: cut one');
    await page.locator('#log-words').press('Enter');
    await expect(page.locator('.sheet .phase-part.now .log-text')).toHaveValue('Made-up: cut one');
    await expect(page.locator('.sheet .phase-part.now .pp-name')).toHaveText('Video');
  });
}

test('words taken to a new note link back to where they were', async ({ page }) => {
  await page.goto('/');
  await jotTitled(page, 'Made-up call', 'send the deck on Friday');
  await open(page, 'Made-up call');
  await page.locator('#words').evaluate((el) => { el.focus(); const text = el.querySelector('.ln').firstChild; getSelection().setBaseAndExtent(text, 0, text, 13); });
  await page.locator('.take-plus').click();
  await page.locator('.ask [data-ask-pick="note"]').click();
  await page.locator('#toast .toast-act', { hasText: 'Open' }).click();
  const link = page.locator('.sheet .taken-from');
  await expect(link).toHaveText('Taken from Made-up call');
  await link.locator('button').click();
  await expect(page.locator('.sheet .title-words')).toHaveValue('Made-up call');
});

test('Pin on a long page leaves him where he was, and the writing tools stay in sight', async ({ page }, info) => {
  mac(info);
  await page.goto('/');
  await jotTitled(page, 'Made-up long page', Array.from({ length: 90 }, (_, i) => `Line ${i} of the made-up page`).join('\n'), { asPage: true });
  await open(page, 'Made-up long page');
  const scrolled = () => page.locator('.sheet').evaluate((el) => Math.max(...[...el.querySelectorAll('.sheet-body, .page-main')].map((one) => one.scrollTop)));
  await page.locator('.sheet .page-main').evaluate((el) => { for (const one of [el, el.closest('.sheet-body')]) one.scrollTop = 900; });
  await expect.poll(scrolled).toBe(900);
  await expect(page.locator('.sheet .write-tool').first()).toBeInViewport();
  await press(page, 'pin');
  await expect(page.locator('.sheet .about')).toContainText('pinned');
  await expect.poll(scrolled).toBe(900);
});

test('a phase with a stage of that name: the page is offered a move there', async ({ page }, info) => {
  mac(info);
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto('/');
  await started(page);
  await makeProject(page, 'Made-up coat', ['Plan', 'Shoot']);
  await jot(page, 'Made-up coat idea');
  await expect(page.locator('#toast')).toContainText('Kept, in Made-up coat, Plan.');
  await open(page, 'Made-up coat idea');
  await pick(page, 'shoot');
  await page.locator('.sheet [data-phase-keep]').click();
  const offer = page.locator('.sheet .stage-offer');
  await expect(offer).toContainText('Move it to the Shoot stage of Made-up coat too?');
  await offer.locator('[data-offer="yes"]').click();
  await expect(page.locator('#toast')).toContainText('Moved to Shoot.');
  await expect(offer).toHaveCount(0);
  await openMove(page);
  await expect(page.locator('.sheet .stage-picks [aria-pressed="true"]')).toHaveText('Shoot');
});

test('Escape on naming the stages keeps the names he typed, and the project', async ({ page }) => {
  await page.goto('/');
  await started(page);
  await page.locator('#view-wall [data-new-project]').click();
  await page.locator('.ask #ask-text').fill('Made-up zine');
  await page.keyboard.press('Enter');
  await page.locator('.ns-lines input').first().fill('Layout');
  await page.keyboard.press('Escape');
  await expect(page.locator('.name-stages')).toHaveCount(0);
  await expect(page.locator('#project-head')).toContainText('Made-up zine');
  await expect(page.locator('#project-head')).toContainText('Layout');
});

test('phone: a checklist typed in a project\'s notebook stays a checklist', async ({ page }) => {
  await page.goto('/?phone');
  await started(page);
  await makeProject(page, 'Made-up menu');
  await page.locator('[data-nb="notebook"]').click();
  await page.locator('#jot-title').click();
  await page.locator('#capture .jot-list').click();
  await page.locator('#capture-text').fill('○ plates\n○ linen');
  await page.locator('#capture .jot-save').click();
  await page.locator('.nb-sticker', { hasText: 'Plates' }).or(page.locator('.nb-sticker', { hasText: 'plates' })).click();
  await expect(page.locator('.sheet .item-words[data-line]')).toHaveCount(2);
});

test('Mac: the page beside the notebook\'s list goes when another stage is picked', async ({ page }, info) => {
  mac(info);
  await page.setViewportSize({ width: 1500, height: 900 });
  await page.goto('/');
  await started(page);
  await makeProject(page, 'Made-up book', ['One']);
  await jotTitled(page, 'Made-up chapter', 'words', { asPage: true });
  await addStage(page, 'Two');
  await page.locator('.stage-line [data-stage-pick="0"]').click();
  await page.locator('[data-nb="notebook"]').click();
  await expect(page.locator('.sheet.docked')).toHaveCount(1);
  await page.locator('.stage-line [data-stage-pick="1"]').click();
  await expect(page.locator('.sheet.docked')).toHaveCount(0);
});
