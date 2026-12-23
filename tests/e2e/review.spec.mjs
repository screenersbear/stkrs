// THE WEEKLY REVIEW OF OLD NOTES (Starky, 2026-12-15: "prompts you once weekly to review old notes and see if you want
// to archive them one by one or in bulk ... let you review them and go back to see other notes before closing out").
// The made-up demo has two loose notes untouched for over two weeks: the lens hire (40 days) and the book list (20).
import { test, expect } from '@playwright/test';
import { watch, press, started } from './_helpers.mjs';

const LENS = 'Lens hire: ask about the 35mm for the winter shoot';
const BOOKS = 'Book list: photo books to look through again';

// A real person's browser: the weekly popup may ask (the tests' browser never gets it otherwise).
async function asAPerson(page, lastAsked) {
  await page.addInitScript((last) => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    localStorage.setItem('stkrs-how-seen', '1');
    if (last) localStorage.setItem('stkrs-review-last', last);
  }, lastAsked);
}

test('from Options, one by one: archive one, step out to another note, come back, keep one, finish', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await started(page);
  await page.locator('#settings-btn').click();
  await expect(page.locator('.sheet')).toContainText('Once a week STKRS asks you to look through notes untouched for two weeks');
  await expect(page.locator('.sheet')).toContainText('2 notes are waiting now.');
  await page.locator('.sheet [data-act="review"]').click();

  const sheet = page.locator('.sheet .review');
  await expect(sheet).toContainText('1 of 2 · 2 notes left');
  await expect(sheet.locator('h2')).toHaveText(LENS); // oldest first
  await expect(sheet).toContainText('Untouched for 5 weeks');
  await sheet.locator('[data-review="archive"]').click();
  await expect(sheet).toContainText('2 of 2 · 1 note left');
  await expect(sheet.locator('h2')).toHaveText(BOOKS);

  // Back shows the one archived, with the way to bring it back.
  await sheet.locator('[data-review="prev"]').click();
  await expect(sheet.locator('h2')).toHaveText(LENS);
  await expect(sheet).toContainText('Archived.');
  await expect(sheet.locator('[data-review-back]')).toHaveText('Bring it back');
  await sheet.locator('[data-review="next"]').click();

  // Open the note itself: closing it comes straight back to the review (Starky, 2026-12-15).
  await sheet.locator('[data-review-open]').click();
  await expect(page.locator('.sheet').first()).toContainText('photo books');
  await page.locator('.sheet [data-act="close"]').first().click();
  await expect(sheet.locator('h2')).toHaveText(BOOKS);
  const bar = page.locator('#review-bar');
  await expect(bar).toHaveCount(0);
  // The back arrow steps out to the wall: any other note, while the review waits in the bar.
  await page.locator('.sheet [data-act="close"]').first().click();
  await expect(bar).toContainText('Weekly review · 1 note left');
  await page.locator('#view-wall .card').first().locator('.card-open').click();
  await expect(bar).toBeHidden(); // under the open note
  await page.locator('.sheet [data-act="close"]').first().click();
  await bar.locator('[data-review="resume"]').click();
  await expect(sheet.locator('h2')).toHaveText(BOOKS);
  await sheet.locator('[data-review="keep"]').click();
  await expect(sheet).toContainText('Kept on the wall.');
  await expect(sheet).toContainText('0 notes left');
  await sheet.locator('[data-review="finish"]').click();
  await expect(page.locator('.toast')).toContainText('Review done, 1 archived. It is always in Options too.');
  await expect(bar).toHaveCount(0);
  await expect(page.locator('#view-wall')).not.toContainText(LENS);
  await expect(page.locator('#view-wall')).toContainText(BOOKS);

  // The kept one waits out the next reviews for a while; the archived one is in the archive.
  await page.locator('#settings-btn').click();
  await expect(page.locator('.sheet')).toContainText('Nothing is waiting now.');
  await page.locator('.sheet [data-act="review"]').click();
  await expect(sheet).toContainText('No old notes to look at.');
  await sheet.locator('[data-review="finish"]').click();
  expect(problems).toEqual([]);
});

test('the weekly popup: All in a list, tick all, archive together, bring one back', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await asAPerson(page, new Date(Date.now() - 8 * 86_400_000).toISOString());
  await page.goto('/');
  const popup = page.locator('.ask');
  await expect(popup).toContainText('Time for the weekly review?');
  await expect(popup).toContainText('The review is always in Options too');
  await popup.locator('[data-ask-pick="list"]').click();

  const sheet = page.locator('.sheet .review');
  await expect(sheet.locator('.review-row')).toHaveCount(2);
  await expect(sheet.locator('[data-review="archive-picked"]')).toBeDisabled();
  await sheet.locator('[data-review="pick-all"]').click();
  await expect(sheet.locator('[data-review="archive-picked"]')).toHaveText('Archive 2 ticked');
  await sheet.locator(`[data-tick]`, { hasText: BOOKS }).click(); // untick one
  await expect(sheet.locator('[data-review="archive-picked"]')).toHaveText('Archive 1 ticked');
  await sheet.locator('[data-review="pick-all"]').click();
  await sheet.locator('[data-review="archive-picked"]').click();
  await expect(popup).toContainText('Archive 2 notes?');
  await popup.locator('[data-ask="yes"]').click();
  await expect(sheet).toContainText('0 notes left');
  await sheet.locator('.review-row', { hasText: BOOKS }).locator('[data-review-back]').click();
  await expect(sheet).toContainText('1 note left');
  await sheet.locator('[data-review="one"]').click(); // the other way to look, same review
  await expect(sheet).toContainText('of 2 · 1 note left');
  await sheet.locator('[data-review="finish"]').click();
  await expect(page.locator('#view-wall')).not.toContainText(LENS);
  await expect(page.locator('#view-wall')).toContainText(BOOKS);

  // Asked once this week: a reload does not ask again.
  await page.reload();
  await expect(page.locator('#view-wall')).toContainText(BOOKS);
  await expect(popup).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('the weekly popup: Not this week says it is in Options, and it asks on a first open too', async ({ page }) => {
  await asAPerson(page, '');
  await page.goto('/');
  const popup = page.locator('.ask');
  await expect(popup).toContainText('2 notes have sat untouched');
  await popup.locator('[data-ask="no"]').click();
  await expect(page.locator('.toast')).toContainText('Not this week. The review is always in Options.');
  await expect(page.locator('.sheet')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('stkrs-review-last'))).toBeTruthy();
});

test('not asked again within the week, and the back arrow steps out with the review waiting', async ({ page }) => {
  await asAPerson(page, new Date(Date.now() - 2 * 86_400_000).toISOString());
  await page.goto('/');
  await expect(page.locator('#view-wall')).toContainText(BOOKS);
  await expect(page.locator('.ask')).toHaveCount(0);
  await page.locator('#settings-btn').click();
  await expect(page.locator('.sheet')).toContainText('Last asked');
  await page.locator('.sheet [data-act="review"]').click();
  await page.locator('.sheet .review [data-review="list"]').click();
  await page.locator('.sheet [data-act="close"]').first().click();
  await expect(page.locator('#review-bar')).toContainText('2 notes left');
  await page.locator('#review-bar [data-review="resume"]').click();
  await expect(page.locator('.sheet .review .review-row')).toHaveCount(2); // the list, as he left it
  await page.locator('.sheet [data-act="close"]').first().click();
  await page.locator('#review-bar [data-review="finish"]').click();
  await expect(page.locator('#review-bar')).toHaveCount(0);
  await expect(page.locator('.toast')).toContainText('Review done.');
});

test('Delete on each note, and archiving inside an opened note comes back to the review', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await started(page);
  await page.locator('#settings-btn').click();
  await page.locator('.sheet [data-act="review"]').click();
  const sheet = page.locator('.sheet .review');
  await expect(sheet.locator('h2')).toHaveText(LENS);

  // Open it, archive it there: back in the review, marked, and on to the next.
  await sheet.locator('[data-review-open]').click();
  await press(page, 'archive');
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(sheet.locator('h2')).toHaveText(BOOKS);
  await expect(sheet).toContainText('2 of 2 · 1 note left');
  await sheet.locator('[data-review="prev"]').click();
  await expect(sheet).toContainText('Archived.');
  await sheet.locator('[data-review="next"]').click();

  // Delete asks first; Not now leaves it.
  await sheet.locator('[data-review="delete"]').click();
  await expect(page.locator('.ask')).toContainText('Delete this note?');
  await page.locator('.ask [data-ask="no"]').click();
  await expect(sheet.locator('h2')).toHaveText(BOOKS);
  await sheet.locator('[data-review="delete"]').click();
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(sheet).toContainText('Deleted.');
  await expect(sheet).toContainText('0 notes left');
  await sheet.locator('[data-review="finish"]').click();
  await expect(page.locator('#view-wall')).not.toContainText(BOOKS);
  await expect(page.locator('#view-wall')).not.toContainText(LENS);
  expect(problems).toEqual([]);
});

test('Bin inside an opened note counts as deleted when it comes back to the review', async ({ page }) => {
  await page.goto('/');
  await started(page);
  await page.locator('#settings-btn').click();
  await page.locator('.sheet [data-act="review"]').click();
  const sheet = page.locator('.sheet .review');
  await sheet.locator('[data-review-open]').click();
  await press(page, 'bin');
  await press(page, 'bin');
  await expect(sheet.locator('h2')).toHaveText(BOOKS);
  await expect(sheet).toContainText('2 of 2 · 1 note left');
  await sheet.locator('[data-review="prev"]').click();
  await expect(sheet).toContainText('Deleted.');
});

// Starky, 2026-12-22: "add 'pin it' as an option too", and going back to a kept note "was formatted weird" (its line
// hung off the left edge).
test('Pin it pins the note and moves on; back on a done note its line sits under the card, and Undo unpins', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await started(page);
  await page.locator('#settings-btn').click();
  await page.locator('.sheet [data-act="review"]').click();
  const sheet = page.locator('.sheet .review');
  const card = page.locator('#view-wall .card', { hasText: LENS });
  const linedUp = async () => {
    const [note, line] = await Promise.all(['.review-note', '.review-done'].map((s) => sheet.locator(s).boundingBox()));
    expect(Math.abs(line.x - note.x)).toBeLessThanOrEqual(1);
  };
  // Both read in the same moment: the sheet may still be sliding in.
  const [pin, bin] = await sheet.evaluate((el) => ['pin', 'delete'].map((act) => el.querySelector(`[data-review="${act}"]`).getBoundingClientRect().y));
  expect(bin).toBe(pin); // Delete never alone on a line of its own
  await sheet.locator('[data-review="pin"]').click();
  await expect(sheet.locator('h2')).toHaveText(BOOKS);
  await page.locator('.sheet [data-act="close"]').first().click(); // out to the wall: it is pinned there
  await expect(page.locator('.sheet')).toHaveCount(0); // faded out
  await expect(card.locator('.card-pin')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#review-bar [data-review="resume"]').click();
  await sheet.locator('[data-review="keep"]').click();
  await expect(sheet).toContainText('Kept on the wall.');
  await linedUp();
  await sheet.locator('[data-review="prev"]').click();
  await expect(sheet).toContainText('Pinned to the top.');
  await linedUp();
  await sheet.locator('[data-review-back]').click();
  await expect(sheet.locator('[data-review="pin"]')).toBeVisible();
  await page.locator('.sheet [data-act="close"]').first().click();
  await expect(card.locator('.card-pin')).toHaveAttribute('aria-pressed', 'false');
  expect(problems).toEqual([]);
});
