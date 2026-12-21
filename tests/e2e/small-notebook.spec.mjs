// THE SMALL WINDOW AND A PROJECT'S NOTEBOOK (Starky, 2026-12-14: "hit back in compact mode and it kept flipping me
// back to the text message I was on before"). The Small window has no room for a page docked beside the list, so the
// list stands alone there, a page opens over it as a note does, none opens by itself, and Back leaves it closed.
// Made-up notes only.
import { test, expect } from '@playwright/test';
import { watch } from './_helpers.mjs';

test('Mac Small window: a notebook page opens over the list, and Back closes it for good', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.setViewportSize({ width: 380, height: 620 });
  await page.goto('/');
  await page.locator('#view-wall .card', { hasText: 'Manifesto lines' }).locator('.card-open').click();
  await page.locator('.sheet .acts [data-act="move"]').click();
  await page.locator('.sheet [data-into="new"]').click();
  await page.locator('.ask .ask-name').click(); // it asks for the name: the note's own title
  await page.locator('.ask [data-ask="yes"]').click(); // it asks first (2026-12-21)
  await page.locator('[data-proj="back"]').click(); // it opened the new project (handoff 22): back to the main wall
  await page.locator('[data-window="compact"]').click();
  await expect(page.locator('html')).toHaveClass(/\bsmall\b/);
  await page.locator('#view-wall .folder:not(.folder-new) .card-open').click();
  await page.locator('.nb-tab[data-nb="notebook"]').click();
  await expect(page.locator('.nb-page')).toHaveCount(1);
  await expect(page.locator('.sheet')).toHaveCount(0); // nothing opens by itself
  const list = await page.locator('.nb-side').boundingBox();
  expect(list.width).toBeGreaterThan(300); // the whole width, no squeezed page column beside it
  await page.locator('.nb-page').click();
  const sheet = page.locator('.sheet.show');
  await expect(sheet).not.toHaveClass(/docked/);
  await expect(sheet.locator('[data-act="close"]')).toBeInViewport();
  await sheet.locator('[data-act="close"]').click();
  await expect(page.locator('.sheet')).toHaveCount(0);
  await page.locator('.nb-tab[data-nb="wall"]').click();
  await page.locator('.nb-tab[data-nb="notebook"]').click();
  await expect(page.locator('.sheet')).toHaveCount(0); // Back stays back: the page does not come again
  await page.locator('[data-proj="back"]').click();
  await expect(page.locator('#project-head')).toBeHidden();
  await expect(page.locator('.sheet')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('Mac: a page docked in the notebook closes when the window goes small, and stays closed back at full', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 800 });
  await page.goto('/');
  await page.locator('#view-wall .card', { hasText: 'Manifesto lines' }).locator('.card-open').click();
  await page.locator('.sheet .acts [data-act="move"]').click();
  await page.locator('.sheet [data-into="new"]').click();
  await page.locator('.ask .ask-name').click(); // it asks for the name: the note's own title
  await page.locator('.ask [data-ask="yes"]').click(); // it asks first (2026-12-21)
  await page.locator('[data-proj="back"]').click(); // it opened the new project (handoff 22): back to the main wall
  await page.locator('#view-wall .folder:not(.folder-new) .card-open').click();
  await page.locator('.nb-tab[data-nb="notebook"]').click();
  await expect(page.locator('.nb-sheet .sheet.docked')).toBeVisible();
  await page.locator('[data-window="compact"]').click();
  await expect(page.locator('.sheet')).toHaveCount(0);
  await page.locator('[data-window="compact"]').click();
  await expect(page.locator('html')).not.toHaveClass(/\bsmall\b/);
  await expect(page.locator('.sheet')).toHaveCount(0);
  await expect(page.locator('.nb-page')).toHaveCount(1);
});

// Starky, 2026-12-20, STKRS on half his PC screen: "look at how squished the page I opened was". With the shelves and
// the Stages column out, a page docked beside the list was a sliver; there it opens over the window instead.
async function intoNotebook(page) {
  await page.goto('/');
  await page.locator('#view-wall .card', { hasText: 'Manifesto lines' }).locator('.card-open').click();
  await page.locator('.sheet .acts [data-act="move"]').click();
  await page.locator('.sheet [data-into="new"]').click(); // it opens the new project by itself (handoff 22)
  await page.locator('.ask .ask-name').click(); // it asks for the name: the note's own title
  await page.locator('.ask [data-ask="yes"]').click(); // it asks first (2026-12-21)
  await expect(page.locator('#project-head')).toBeVisible();
  await page.locator('.nb-tab[data-nb="notebook"]').click();
}

test('Mac: in a half-screen window a notebook page opens over the window, wide enough to read', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.setViewportSize({ width: 1135, height: 800 });
  await intoNotebook(page);
  await expect(page.locator('.nb-page')).toHaveCount(1);
  await expect(page.locator('.sheet')).toHaveCount(0); // nothing squeezed in beside the list
  await page.locator('.nb-page').click();
  const sheet = page.locator('.sheet.show');
  await expect(sheet).not.toHaveClass(/docked/);
  expect((await sheet.boundingBox()).width).toBeGreaterThan(600);
  await sheet.locator('[data-act="close"]').click();
  await expect(page.locator('.sheet')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('Mac: a docked page moves over the window when the window narrows, still open', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 800 });
  await intoNotebook(page);
  await expect(page.locator('.nb-sheet .sheet.docked')).toBeVisible();
  await page.setViewportSize({ width: 1135, height: 800 });
  const sheet = page.locator('.sheet.show');
  await expect(sheet).not.toHaveClass(/docked/);
  await expect(sheet).toBeVisible();
  expect((await sheet.boundingBox()).width).toBeGreaterThan(600);
});
