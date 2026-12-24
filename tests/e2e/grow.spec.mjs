// PAGE TURNS THE NOTE INTO A PAGE, IN PLACE (handoff 21, Starky, 2026-12-15: "should growing just transform a sticker
// into a page, in which case the button should just say page?"; "keep it in place"; "yes but don't drop the confirm
// box"). It still asks first, in a popup in the middle of the screen (Starky, 2026-12-06: "I hit grow and it removed my
// list"). Same card, same place; Undo turns it back. Notes that grew a page beside them before keep their corner and route.
import { test, expect } from '@playwright/test';
import { watch, jot, press, showMore, started } from './_helpers.mjs';

for (const where of ['/', '/?phone']) {
  const look = where === '/' ? 'Mac' : 'Phone';
  test(`${look}: Page asks first, turns a checklist into a page where it is, and Undo turns it back`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    await started(page);
    await jot(page, 'Studio kit\n- [ ] haze\n- [x] sandbags');
    const all = page.locator('#view-wall .card');
    await expect(all.filter({ hasText: 'Studio kit' })).toHaveCount(1);
    const before = await all.count();
    const card = all.filter({ hasText: 'Studio kit' });
    const id = await card.getAttribute('data-id');
    await card.locator('.card-open').click();
    await page.locator('.sheet [data-act="pin"]').click(); // a pinned note stays pinned
    await showMore(page); // Page sits behind More (2026-12-16)
    const ring = page.locator('.sheet [data-act="grow"]');
    await expect(ring).toHaveAttribute('aria-label', 'Page');
    await expect(page.locator('.sheet .acts .act:has([data-act="grow"]) .sh')).toHaveText('Page');
    await ring.click();
    const popup = page.locator('.ask');
    await expect(popup).toContainText('Turn this note into a page?');
    await expect(popup).toContainText('Every item comes with it, as a line.');
    await expect(popup.locator('[data-ask="yes"]')).toHaveText('Make it a page');
    await popup.locator('[data-ask="yes"]').click();
    await expect(popup).toHaveCount(0);
    await expect(page.locator('#toast')).toContainText('Now a page.');
    await expect(page.locator('.sheet .about')).toContainText('A page, pinned');
    await expect(page.locator('.sheet .about')).toContainText('started as a checklist');
    await expect.poll(() => page.locator('#words').evaluate((el) => el.value)).toBe('Studio kit\n- [ ] haze\n- [x] sandbags');
    await showMore(page);
    await expect(page.locator('.sheet [data-act="grow"]')).toHaveCount(0); // already a page
    await page.locator('.sheet .more-row [data-act="more"]').click(); // its X, where More was
    await expect(all).toHaveCount(before); // no new card
    const same = page.locator(`#view-wall .card[data-id="${id}"]`);
    await expect(same.locator('.card-foot > span').first()).toContainText('Page');
    await page.locator('#toast .toast-act', { hasText: 'Undo' }).click();
    await expect(page.locator('.sheet .about b')).toHaveText('A checklist, pinned');
    await expect(page.locator('.sheet .checklist .tick')).toHaveCount(2);
    await expect(same.locator('.card-foot > span').first()).toHaveText('1 of 2 done'); // the wall shows it once it is kept
    await page.reload();
    await expect(all).toHaveCount(before);
    await expect(page.locator(`#view-wall .card[data-id="${id}"] .card-foot > span`).first()).toHaveText('1 of 2 done');
    expect(problems).toEqual([]);
  });
}

test('Page asked, then Not now or Escape: nothing changes, the note stays open', async ({ page }) => {
  await page.goto('/');
  await started(page);
  await jot(page, 'Light ideas\n- [ ] bounce');
  await page.locator('#view-wall .card', { hasText: 'Light ideas' }).locator('.card-open').click();
  const kind = await page.locator('.sheet .about b').innerText();
  const cards = page.locator('#view-wall .card', { hasText: 'Light ideas' });
  await press(page, 'grow');
  await page.locator('.ask [data-ask="no"]').click();
  await expect(page.locator('.ask')).toHaveCount(0);
  await press(page, 'grow');
  await page.keyboard.press('Escape');
  await expect(page.locator('.ask')).toHaveCount(0);
  await expect(page.locator('.sheet')).toBeVisible(); // Escape closed only the popup
  await expect(page.locator('.sheet .about b')).toHaveText(kind);
  await expect(cards).toHaveCount(1);
});

test('Undo after writing on the new page: it stays a page, words kept', async ({ page }) => {
  await page.goto('/');
  await started(page);
  await jot(page, 'Made-up: a line to write on');
  await page.locator('#view-wall .card', { hasText: 'Made-up: a line to write on' }).locator('.card-open').click();
  await press(page, 'grow');
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('.sheet .about')).toContainText('started as a line');
  await page.locator('#words').evaluate(async (el) => { await customElements.whenDefined('page-words'); el.toEnd(); });
  await page.keyboard.type(' and more');
  await page.locator('#toast .toast-act', { hasText: 'Undo' }).click();
  await expect(page.locator('#toast')).toContainText('It has changed since, so it stays a page.');
  await expect(page.locator('.sheet .about b')).toHaveText('A page');
  await expect.poll(() => page.locator('#words').evaluate((el) => el.value)).toBe('Made-up: a line to write on and more');
});

// Notes that grew a page beside them before handoff 21 keep their folded corner and dotted route (Starky, 2026-12-07).
test('an old note with a page grown beside it still has its folded corner and its route', async ({ page }) => {
  await page.goto('/');
  await started(page);
  await expect(page.locator('#view-wall .card').first()).toBeVisible();
  const made = new Date(Date.now() - 86_400_000).toISOString(); // yesterday: a note two weeks old leaves the wall's first section
  const note = { id: '20261210-100000-oldn', made, changed: made, kind: 'note', shelf: 'Ideas', text: 'Made-up old note' };
  const grown = { id: '20261210-100100-oldp', made, changed: made, kind: 'page', shelf: 'Ideas', grewFrom: note.id, text: 'Made-up old note\n\n## Log\n\n### 2026-12-10 10:00 (+00:00) · STKRS\nStarted as a note: Made-up old note\n' };
  for (const scrap of [note, grown]) expect((await page.request.post('/api/save', { data: { scrap } })).ok()).toBe(true);
  await page.reload();
  const oldNote = page.locator(`#view-wall .card[data-id="${note.id}"]`);
  await expect(oldNote.locator('.card-grown')).toHaveCount(1);
  await expect(page.locator(`#view-wall .card[data-id="${grown.id}"] .card-foot > span`).first()).toHaveText('Page · grew from a note');
  await expect(page.locator('#view-wall .wall-routes path')).toHaveCount(1);
  await oldNote.locator('.card-grown').click();
  await expect(page.locator('.sheet .about')).toContainText('A page · started as a note');
});
