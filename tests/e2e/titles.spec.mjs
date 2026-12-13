// A STICKER'S OWN TITLE (Starky, 2026-12-07: a popup after the plus, "and then an ability to edit it later"; his pick:
// after every plus), and the shelf's name at the top of an open note that opens Move ("an ability to change the shelf
// a sticker is on if it got mislabeled"). Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch, jot } from './_helpers.mjs';

for (const where of ['/', '/?phone']) {
  test(`${where}: the plus asks for a title (the phone: first, in the box); it shows on the card, is kept, and can be changed in the note`, async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL).origin);
    await page.goto(where);
    if (where === '/') {
      await page.locator('#capture-text').fill('Made-up: bring the long lens');
      await page.locator('#capture .capture-go').click();
      await expect(page.locator('.ask-title')).toHaveText('Add a title?');
      await expect(page.locator('#ask-text')).toBeFocused();
      await page.keyboard.type('Made-up pier at dusk');
      await page.keyboard.press('Enter');
    } else { // the phone asks for the title first, in the box (handoff 15)
      await page.locator('#capture').click();
      await page.keyboard.type('Made-up pier at dusk');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Made-up: bring the long lens');
      await page.locator('#capture .jot-save').click();
      await expect(page.locator('.ask')).toHaveCount(0);
    }
    const card = page.locator('#view-wall .card', { hasText: 'Made-up pier at dusk' });
    await expect(card.locator('.card-title')).toHaveText('Made-up pier at dusk');
    await expect(card.locator('.card-body')).toHaveText('Made-up: bring the long lens'); // his words, under it
    await page.reload();
    await card.locator('.card-open').click();
    const box = page.locator('.sheet #title-words');
    await expect(box).toHaveValue('Made-up pier at dusk');
    await box.fill('Made-up pier at night');
    await box.press('Enter');
    await expect(page.locator('#toast')).toContainText('Title kept.');
    await page.locator('.sheet [data-act="close"]').click();
    await expect(page.locator('#view-wall .card-title', { hasText: 'Made-up pier at night' })).toHaveCount(1);
    expect(problems).toEqual([]);
  });
}

test('Return on an empty box, No title or Escape keep the sticker without a title', async ({ page }) => {
  await page.goto('/');
  for (const [words, answer] of [['Made-up first thought', 'Enter'], ['Made-up second thought', 'no'], ['Made-up third thought', 'Escape']]) {
    await page.locator('#capture-text').fill(words);
    await page.locator('#capture .capture-go').click();
    await expect(page.locator('.ask')).toHaveCount(1);
    if (answer === 'no') await page.locator('.ask [data-ask="no"]').click();
    else await page.keyboard.press(answer);
    await expect(page.locator('.ask')).toHaveCount(0);
    await expect(page.locator('#view-wall .card-title', { hasText: words })).toHaveCount(1); // called by its first line
  }
  await expect(page.locator('#capture-text')).toBeFocused(); // ready for the next one
});

for (const where of ['/', '/?phone']) {
  test(`${where}: the shelf's name at the top of a note opens the shelves; picking one moves it`, async ({ page }) => {
    await page.goto(where);
    await jot(page, 'Made-up mislabeled thought');
    await page.locator('#view-wall .card', { hasText: 'Made-up mislabeled thought' }).locator('.card-open').click();
    const shelf = page.locator('.sheet .shelf-btn');
    await expect(shelf).toHaveAttribute('aria-expanded', 'false');
    await shelf.click();
    await expect(shelf).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.sheet .move-panel')).toBeInViewport();
    await page.locator('.sheet .pick[data-shelf="Writing"]').click();
    await expect(page.locator('#toast')).toContainText('Moved to Writing.');
    await expect(page.locator('.sheet .shelf-btn span')).toHaveText('Writing');
    await expect(page.locator('.sheet .move-panel')).toHaveCount(0);
  });
}
