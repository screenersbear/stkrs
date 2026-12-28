// A PROJECT'S STAGES ARE PLACES (item 29, Starky, 2026-12-21: "you should always be able to jump back and forth between
// stages though without losing any info"): named when the project starts, gone to and back with nothing moved, each
// with its own log and All stages in one run (2026-12-22), renamed, added and deleted. Made-up notes only.
import { test, expect } from '@playwright/test';
import { addStage, jot, logReady, makeProject, showLog, started, watch } from './_helpers.mjs';

const folder = (page) => page.locator('#view-wall .folder:not(.folder-new)');
const cards = (page) => page.locator('#view-wall .card:not(.folder)');
const line = (page) => page.locator('#project-head .stage-line');
const col = (page) => page.locator('.stage-col');
const goTo = (page, name) => col(page).locator('.sc-go', { hasText: name }).click();
// The phone shows the stages under its Stages tab; the Mac always has them at the right.
const showStages = async (page, mac) => { if (!mac) await page.locator('.nb-tab[data-nb="log"]').click(); };
const showWall = async (page, mac) => { if (!mac) await page.locator('.nb-tab[data-nb="wall"]').click(); };
async function open(page, where, info) {
  test.skip(where === '/' && info.project.name !== 'desktop-chrome', 'the Mac panel needs a wide window');
  if (where === '/') await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto(where);
  await started(page);
}

for (const where of ['/', '/?phone']) {
  const mac = where === '/';
  const on = mac ? 'Mac' : 'Phone';
  test(`${on}: four stages planned; what he adds stays where he put it while he jumps back and forth`, async ({ page, baseURL }, info) => {
    const problems = watch(page, new URL(baseURL).origin);
    await open(page, where, info);
    await makeProject(page, 'Made-up film', ['What and why', 'The look', 'Shoot it', 'Review']);
    await expect(line(page)).toContainText('Stage 1 of 4');
    await expect(page.locator('.stage-head')).toHaveText('Nothing in this stage yet');
    await jot(page, 'Made-up: why it matters');
    await line(page).locator('.st-go').nth(1).click(); // on to stage 2
    await expect(line(page)).toContainText('Stage 2 of 4');
    await expect(cards(page)).toHaveCount(0);
    await jot(page, 'Made-up: photo reference');
    await expect(page.locator('.stage-head')).toHaveText('1 note in this stage');
    await line(page).locator('.st-go').nth(2).click();
    await expect(cards(page)).toHaveCount(0);
    await line(page).locator('.st-go').nth(0).click();
    await expect(cards(page)).toHaveText([/why it matters/]);
    await line(page).locator('.st-go').nth(1).click();
    await expect(cards(page)).toHaveText([/photo reference/]);

    // Each stage has its own log; All stages runs the whole project, and one press goes back.
    await showStages(page, mac);
    await expect(col(page).locator('.sc-pick.here')).toContainText('Stage 2 · you are here');
    await expect(col(page).locator('.sc-pick.here small')).toContainText('1 note · since ');
    // No black line round it (Starky, 2026-12-28): its fill sets it apart, white on the phone and cream on the Mac's paper.
    await expect(col(page).locator('.sc-pick.here')).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
    await expect(col(page).locator('.sc-pick.here')).toHaveCSS('background-color', mac ? 'rgb(243, 242, 235)' : 'rgb(255, 255, 255)');
    await expect(col(page).locator('.sc-name')).toHaveText(['The look']);
    await goTo(page, 'All stages');
    await expect(col(page).locator('.sc-name')).toHaveText(['Review', 'Shoot it', 'The look', 'What and why']);
    await showWall(page, mac);
    await expect(cards(page)).toHaveCount(2);
    await expect(page.locator('.stage-head')).toContainText('2 notes in all stages');
    await page.locator('.stage-head .stage-all').click();
    await expect(cards(page)).toHaveCount(1);

    // Kept: the same stage, with the same thing in it, after a reload; the folder says which one.
    await page.reload();
    await expect(folder(page).locator('.folder-stage')).toContainText('The look');
    await folder(page).locator('.card-open').click();
    await expect(cards(page)).toHaveText([/photo reference/]);
    expect(problems).toEqual([]);
  });

  test(`${on}: rename, add, and delete a stage: empty, then full three ways, each after a Cancel`, async ({ page, baseURL }, info) => {
    const problems = watch(page, new URL(baseURL).origin);
    await open(page, where, info);
    await makeProject(page, 'Made-up show', ['One', 'Two']);
    await jot(page, 'Made-up: first');
    await showStages(page, mac);
    await col(page).locator('[data-stage-rename="0"]').click();
    await page.locator('#ask-text').fill('The start');
    await page.locator('.ask [data-ask="yes"]').click();
    await expect(line(page)).toContainText('The start');
    await expect(col(page).locator('.sc-open')).toHaveCount(1); // what is in it stays

    const fill = async (name, words) => { // a new stage with a sticker in it
      await addStage(page, name);
      await showWall(page, mac);
      await jot(page, words);
      await showStages(page, mac);
      await expect(col(page).locator('.sc-open')).toHaveCount(1);
    };
    const remove = async (say) => { await col(page).locator('[data-stage-delete]').click(); await expect(page.locator('.ask-words')).toHaveText(say); };
    const cancel = async () => { await page.locator('.ask [data-ask="no"]', { hasText: 'Cancel' }).click(); await expect(page.locator('.ask')).toHaveCount(0); };
    const count = (n) => expect(col(page).locator('[data-stage-pick]:not([data-stage-pick="-1"]), .sc-pick.here')).toHaveCount(n);

    await goTo(page, 'Two'); // empty: it asks once
    await remove('Two is empty.');
    await cancel();
    await count(2);
    await remove('Two is empty.');
    await page.locator('.ask [data-ask="yes"]').click();
    await count(1);
    await expect(line(page)).toContainText('Stage 1 of 1');
    await expect(col(page).locator('[data-stage-delete]')).toHaveCount(0); // never without a stage

    await fill('Keep me', 'Made-up: kept'); // full, 1: kept in the project
    await remove('Keep me holds 1 note.');
    await cancel();
    await remove('Keep me holds 1 note.');
    await page.locator('.ask [data-ask-pick="keep"]').click();
    await expect(line(page)).toContainText('The start');
    await expect(col(page).locator('.sc-open')).toHaveText([/kept/, /first/]);

    await fill('Out', 'Made-up: to the wall'); // full, 2: to the main wall
    await remove('Out holds 1 note.');
    await page.locator('.ask [data-ask-pick="wall"]').click();
    await count(1);
    await fill('Bin', 'Made-up: thrown away'); // full, 3: deleted
    await remove('Bin holds 1 note.');
    await page.locator('.ask [data-ask-pick="all"]').click();
    await count(1);
    await expect(col(page).locator('.sc-open')).toHaveCount(2);
    await page.locator('[data-proj="back"]').click();
    await expect(cards(page).filter({ hasText: 'to the wall' })).toHaveCount(1);
    await expect(cards(page).filter({ hasText: 'thrown away' })).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test(`${on}: the project archived with its stages, and brought back`, async ({ page, baseURL }, info) => {
    const problems = watch(page, new URL(baseURL).origin);
    await open(page, where, info);
    await makeProject(page, 'Made-up project', ['Idea', 'Building']);
    await jot(page, 'Made-up: first note');
    await page.locator('[data-proj="settings"]').click();
    await page.locator('[data-set="archive"]').click();
    await page.locator('.ask [data-choice="video"]').click();
    await page.locator('.ask [data-ask="yes"]').click();
    await expect(page.locator('#project-head')).toBeHidden();
    await expect(folder(page)).toHaveCount(0);
    await expect(cards(page).filter({ hasText: 'first note' })).toHaveCount(0);
    await page.locator('#toast button', { hasText: 'Undo' }).click();
    await expect(folder(page).locator('.folder-stage .st-dot')).toHaveCount(2);
    expect(problems).toEqual([]);
  });
}

test('Mac: a page\'s updates show in its stage, and its own log is unchanged', async ({ page }, info) => {
  await open(page, '/', info);
  await makeProject(page, 'Made-up page project', ['Idea', 'Shoot']);
  await jot(page, 'Made-up: the page', { asPage: true });
  await line(page).locator('.st-go').nth(1).click();
  await goTo(page, 'All stages');
  await cards(page).filter({ hasText: 'Made-up: the page' }).locator('.card-open').click();
  await showLog(page); // handoff 22: a new page's log starts with the Update ring
  for (const words of ['Made-up: one', 'Made-up: two', 'Made-up: three']) {
    await logReady(page);
    await page.locator('.sheet #log-words').fill(words);
    await page.locator('.sheet #log-words').press('Enter');
  }
  await expect(page.locator('.sheet .page-log > .sh')).toHaveText('Log · 3 updates'); // the page's own log, as before
  await expect(page.locator('.sheet [data-stage-add], .sheet .stage-col')).toHaveCount(0); // no stage controls inside a page
  await page.locator('.sheet [data-act="close"]').click();
  await goTo(page, 'Idea'); // where the page is, so its updates are too, though he was on Shoot
  await expect(col(page).locator('.sc-open > span')).toHaveCount(4);
  await expect(col(page).locator('.sc-open > span', { hasText: /one|two|three/ })).toHaveText(['Made-up: three', 'Made-up: two', 'Made-up: one']);
  await col(page).locator('.sc-open', { hasText: 'three' }).click(); // opens the page
  await expect(page.locator('.sheet .page-log')).toBeVisible();
});
