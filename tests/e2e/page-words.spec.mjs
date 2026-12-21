// A PAGE FROM THE FIRST WORD, WRITTEN AS IT LOOKS (Starky, 2026-12-12): the jot bar's Page switch keeps a page with no
// note to grow it from, and in a page a heading is big, a bullet a dot and a checkbox a ring, with no # or - [ ]
// showing. Return carries a list on to the next line; the file is still plain markdown.
import { test, expect } from '@playwright/test';
import { watch, LINE_START, started } from './_helpers.mjs';

const valueOf = (words) => words.evaluate((el) => el.value);

async function startPage(page, title, words) {
  await page.locator('#jot-title').click();
  await page.locator('#capture .jot-page').click();
  await expect(page.locator('#capture .jot-page')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#jot-title').fill(title);
  await page.locator('#capture-text').fill(words);
  await page.locator('#capture .jot-save').click();
  const card = page.locator('#view-wall .card', { hasText: title });
  await expect(card).toBeVisible();
  return card;
}

test('the Page switch keeps a page straight away, with no note behind it and no dotted route', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await started(page);
  const card = await startPage(page, 'Treatment for the rooftop shoot', '## Mood\nBlue hour, wet streets');
  await expect(page.locator('#view-wall .card', { hasText: 'Blue hour' })).toHaveCount(1); // one card: the page, no note behind it
  await expect(card).not.toHaveAttribute('data-grew', /./);
  await expect(page.locator('#capture .jot-page')).toHaveAttribute('aria-pressed', 'false'); // ready for a plain note again
  await card.locator('.card-open').click();
  await expect(page.locator('.sheet .about b')).toHaveText('A page');
  expect(problems).toEqual([]);
});

// In the green box (handoff 15) the Page switch always reads Page. Note | Checklist | Page sit together, Note on at the
// start, and the white box with a thin ink edge slides under the one that is on (Starky, 2026-12-21).
test('the Page switch turns on and off, and Checklist turns it off', async ({ page }) => {
  await page.goto('/');
  await started(page);
  await page.locator('#jot-title').click();
  const button = page.locator('#capture .jot-page');
  const note = page.locator('#capture .jot-note');
  const slide = page.locator('#capture .jot-slide');
  const cap = page.locator('#capture .jot-cap');
  const under = async (b) => { const s = await slide.boundingBox(); const r = await b.boundingBox(); return Math.abs(s.x - r.x) < 1 && Math.abs(s.width - r.width) < 1; };
  await expect(note).toHaveAttribute('aria-pressed', 'true');
  await expect(cap).toHaveText('Title');
  await expect(slide).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect.poll(() => under(note)).toBe(true);
  await expect(button).toHaveText('Page');
  await button.click();
  await expect(button).toHaveText('Page');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(note).toHaveAttribute('aria-pressed', 'false');
  await expect(cap).toHaveText('Page title');
  await expect.poll(() => under(button)).toBe(true); // the highlight moved to Page
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(note).toHaveAttribute('aria-pressed', 'true');
  await button.click();
  await note.click(); // Note takes it back too
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(cap).toHaveText('Title');
  await button.click();
  await page.locator('#capture .jot-list').click(); // Checklist turns the page off
  await expect(cap).toHaveText('Checklist title');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
});

test('with Page on, Return starts a new line in the bar; the Checklist switch turns it off', async ({ page }) => {
  await page.goto('/');
  await started(page);
  const box = page.locator('#capture-text');
  await page.locator('#jot-title').click();
  await page.locator('#capture .jot-page').click();
  await box.pressSequentially('one');
  await box.press('Enter');
  await box.pressSequentially('two');
  await expect(box).toHaveValue('one\ntwo'); // not kept yet
  await page.locator('#capture .jot-list').click();
  await expect(page.locator('#capture .jot-page')).toHaveAttribute('aria-pressed', 'false');
  await expect(box).toHaveValue('○ one\n○ two');
  await page.locator('#capture .jot-page').click();
  await expect(page.locator('#capture .jot-list')).toHaveAttribute('aria-pressed', 'false');
  await expect(box).toHaveValue('one\ntwo'); // a page has no rings
});

test('a page shows headings, bullets and boxes as they look, and lists carry on when Return is pressed', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await started(page);
  const card = await startPage(page, 'Shot list page', '# Plan\n- fog\n- [ ] tape');
  await card.locator('.card-open').click();
  const words = page.locator('.sheet #words');
  await expect(words).toBeFocused();
  // No marks in sight: the heading is big, the bullet and box are drawn.
  await expect(words.locator('.ln[data-kind="h1"]')).toHaveText('Plan');
  await expect(words.locator('.ln[data-kind="bullet"]')).toHaveText('fog');
  await expect(words.locator('.ln[data-kind="todo"]')).toHaveText('tape');
  expect(await words.innerText()).not.toMatch(/#|- \[/);
  // Return after the box: a new box. Typed, then Return twice: the empty box leaves the list.
  await page.keyboard.press('Enter');
  await page.keyboard.type('gels');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Notes after');
  await expect.poll(() => valueOf(words)).toBe('# Plan\n- fog\n- [ ] tape\n- [ ] gels\nNotes after');
  // "- " at the start of a plain line makes it a bullet, and the bullet carries on.
  await page.keyboard.press('Enter');
  await page.keyboard.type('- haze');
  await expect(words.locator('.ln[data-kind="bullet"]')).toHaveCount(2);
  await page.keyboard.press('Enter');
  await page.keyboard.type('neon');
  await expect.poll(() => valueOf(words)).toBe('# Plan\n- fog\n- [ ] tape\n- [ ] gels\nNotes after\n- haze\n- neon');
  // Backspace before a bullet's first letter makes it a plain line again.
  await page.keyboard.press(LINE_START);
  await page.keyboard.press('Backspace');
  await expect.poll(() => valueOf(words)).toMatch(/- haze\nneon$/);
  // The ring ticks the box.
  const tape = words.locator('.ln', { hasText: 'tape' });
  await tape.click({ position: { x: 8, y: 12 } });
  await expect(tape).toHaveAttribute('data-kind', 'done');
  await expect.poll(() => valueOf(words)).toContain('- [x] tape');
  // Kept as plain markdown: closed and opened again, every line is there.
  await page.locator('[data-act="close"]').click();
  await card.locator('.card-open').click();
  await expect(page.locator('.sheet #words .ln[data-kind="done"]')).toHaveText('tape');
  expect(problems).toEqual([]);
});

test('pasted lines keep their marks and land where the caret is', async ({ page }) => {
  await page.goto('/');
  await started(page);
  const card = await startPage(page, 'Paste page', 'Start');
  await card.locator('.card-open').click();
  const words = page.locator('.sheet #words');
  await words.evaluate((el) => {
    el.toEnd();
    // A paste as the browser sends it (WebKit can't build a ClipboardEvent with data, so the data is put on by hand).
    const paste = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(paste, 'clipboardData', { value: { getData: () => ' here\n## Light\n- [ ] key' } });
    el.dispatchEvent(paste);
  });
  await expect.poll(() => valueOf(words)).toBe('Start here\n## Light\n- [ ] key');
  await expect(words.locator('.ln[data-kind="h2"]')).toHaveText('Light');
});

// Starky, 2026-12-21: "formatting options above the typing area even in the quick type if you select page, but let's
// make them icons for each, not words". The tools show only with Page on, as icons, and type into the body.
test('with Page on, the writing tools sit over the body as icons and write into it', async ({ page }) => {
  await page.goto('/?phone');
  await started(page);
  await page.locator('#jot-title').click();
  const tools = page.locator('#capture .write-tools');
  await expect(tools).toBeHidden(); // a plain note: no tools
  await page.locator('#capture .jot-page').click();
  await expect(tools).toBeVisible();
  await expect(tools.locator('.write-tool')).toHaveCount(5);
  await expect(tools).toHaveText(''); // icons, no words
  await expect(tools.locator('[data-tool="bold"]')).toHaveAttribute('aria-label', 'Bold');
  const head = await page.locator('#capture .jot-head').boundingBox();
  const bar = await tools.boundingBox();
  const body = await page.locator('#capture .jot-box').boundingBox();
  expect(bar.y).toBeGreaterThanOrEqual(head.y + head.height - 1); // under the title
  expect(body.y).toBeGreaterThanOrEqual(bar.y + bar.height - 1); // over the typing area
  await page.locator('#capture-text').click();
  await page.keyboard.type('Shot list');
  await tools.locator('[data-tool="heading"]').click();
  await expect(page.locator('#capture-text')).toBeFocused(); // the caret stays in the body
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('wide');
  await tools.locator('[data-tool="checkbox"]').click();
  await expect(page.locator('#capture-text')).toHaveValue('## Shot list\n- [ ] wide');
  await page.locator('#capture .jot-list').click();
  await expect(tools).toBeHidden(); // Checklist: no page tools
});
