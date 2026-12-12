// GROW, SAFELY (Starky, 2026-12-06: "I hit grow and it removed my list"). Grow asks first and says what it will do,
// in a popup in the middle of the screen (Starky, 2026-12-07).
// Since 2026-12-06 ("New page beside the note") it keeps the note as it is and makes a new page beside it, with the
// note's words; Undo throws the page away and opens the note again.
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

test('Grow asks first, keeps the note, makes a page beside it, and Undo throws the page away', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await page.locator('#capture-text').fill('Studio kit\n- [ ] haze\n- [x] sandbags');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  const cards = page.locator('#view-wall .card', { hasText: 'Studio kit' });
  await expect(cards).toHaveCount(1);
  await cards.locator('.card-open').click();
  const grow = page.locator('.sheet [data-act="grow"]');
  await grow.click();
  const popup = page.locator('.ask');
  await expect(popup).toBeVisible();
  await expect(popup).toContainText('Every item comes with it');
  await expect(page.locator('#toast')).not.toContainText('Every item comes with it');
  await expect(page.locator('.sheet .about b')).toHaveText('A checklist');
  await popup.locator('[data-ask="yes"]').click();
  await expect(popup).toHaveCount(0);
  await expect(page.locator('#toast')).toContainText('A new page, beside the note.');
  await expect(page.locator('.sheet .about b')).toHaveText('A page');
  await expect.poll(() => page.locator('#words').evaluate((el) => el.value)).toMatch(/haze[\s\S]*sandbags/); // a page's words (ui/components/page-words.js)
  await expect(cards).toHaveCount(2);
  const note = page.locator('#view-wall .card:not([data-grew])', { hasText: 'Studio kit' });
  await expect(note.locator('.card-foot > span').first()).toHaveText('1 of 2 done'); // the note is as it was
  await expect(page.locator('#view-wall .card[data-grew]')).toHaveCount(1);
  await expect(page.locator('#view-wall .card[data-grew] .card-foot > span').first()).toHaveText('Page · grew from a note');
  await page.locator('#toast .toast-act', { hasText: 'Undo' }).click();
  await expect(cards).toHaveCount(1);
  await expect(page.locator('#view-wall .card[data-grew]')).toHaveCount(0);
  await expect(page.locator('.sheet .about b')).toHaveText('A checklist');
  await expect(page.locator('.sheet .checklist .tick')).toHaveCount(2);
  await page.reload();
  await expect(cards).toHaveCount(1); // the thrown-away page does not come back
  expect(problems).toEqual([]);
});

test('Grow asked, then Not now or Escape: nothing changes, the note stays open', async ({ page }) => {
  await page.goto('/');
  await page.locator('#capture-text').fill('Light ideas\n- [ ] bounce');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  await page.locator('#view-wall .card', { hasText: 'Light ideas' }).locator('.card-open').click();
  const kind = await page.locator('.sheet .about b').innerText();
  const cards = page.locator('#view-wall .card', { hasText: 'Light ideas' });
  await page.locator('.sheet [data-act="grow"]').click();
  await page.locator('.ask [data-ask="no"]').click();
  await expect(page.locator('.ask')).toHaveCount(0);
  await page.locator('.sheet [data-act="grow"]').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.ask')).toHaveCount(0);
  await expect(page.locator('.sheet')).toBeVisible(); // Escape closed only the popup
  await expect(page.locator('.sheet .about b')).toHaveText(kind);
  await expect(cards).toHaveCount(1);
});

// The note that grew wears a folded corner, and a press on the corner opens the page (Starky, 2026-12-07).
test('the note that grew a page has a folded corner that opens the page; the page has none', async ({ page }) => {
  await page.goto('/');
  await page.locator('#capture-text').fill('Made-up idea for a long piece');
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  const note = page.locator('#view-wall .card:not([data-grew])', { hasText: 'Made-up idea for a long piece' });
  await expect(note.locator('.card-grown')).toHaveCount(0);
  await note.locator('.card-open').click();
  await page.locator('.sheet [data-act="grow"]').click();
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('.sheet .about b')).toHaveText('A page');
  await page.keyboard.press('Escape');
  await expect(page.locator('.sheet')).toHaveCount(0);
  await expect(note.locator('.card-grown')).toHaveCount(1);
  await expect(page.locator('#view-wall .card[data-grew] .card-grown')).toHaveCount(0);
  await note.locator('.card-grown').click();
  await expect(page.locator('.sheet .about b')).toHaveText('A page');
});
