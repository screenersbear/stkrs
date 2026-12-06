// GROW, SAFELY (Starky, 2026-12-06: "I hit grow and it removed my list"). Grow asks first and says what it will do.
// Since 2026-12-06 ("New page beside the note") it keeps the note as it is and makes a new page beside it, with the
// note's words; Undo throws the page away and opens the note again.
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

test('Grow asks first, keeps the note, makes a page beside it, and Undo throws the page away', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  await page.locator('#capture-text').fill('Studio kit\n- [ ] haze\n- [x] sandbags');
  await page.locator('#capture .capture-go').click();
  const cards = page.locator('#view-wall .card', { hasText: 'Studio kit' });
  await expect(cards).toHaveCount(1);
  await cards.locator('.card-open').click();
  const grow = page.locator('.sheet [data-act="grow"]');
  await grow.click();
  await expect(page.locator('#toast')).toContainText('Every item comes with it');
  await expect(page.locator('.sheet [data-act="grow"]')).toHaveAttribute('aria-label', 'Sure?');
  await expect(page.locator('.sheet .about b')).toHaveText('A checklist');
  await page.locator('.sheet [data-act="grow"]').click();
  await expect(page.locator('#toast')).toContainText('A new page, beside the note.');
  await expect(page.locator('.sheet .about b')).toHaveText('A page');
  await expect(page.locator('#words')).toHaveValue(/haze[\s\S]*sandbags/);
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

test('Grow armed, then any other press: nothing changes', async ({ page }) => {
  await page.goto('/');
  await page.locator('#capture-text').fill('Light ideas\n- [ ] bounce');
  await page.locator('#capture .capture-go').click();
  await page.locator('#view-wall .card', { hasText: 'Light ideas' }).locator('.card-open').click();
  const kind = await page.locator('.sheet .about b').innerText();
  await page.locator('.sheet [data-act="grow"]').click();
  await page.locator('.sheet [data-act="pin"]').click();
  await expect(page.locator('.sheet [data-act="grow"]')).toHaveAttribute('aria-label', 'Grow');
  await expect(page.locator('.sheet .about b')).toHaveText(`${kind}, pinned`);
});
