// The phone's sync, when something is wrong (2026-12-24). GitHub is a stand-in; the keys are made up.
import { test, expect } from '@playwright/test';
import { pairLink } from '../../ui/logic/pair.mjs';
import { started } from './_helpers.mjs';

const REPO = 'screenersbear/rounds-data';
const key = (letter) => `github_pat_${letter.repeat(60)}`;
const link = (letter, repo = REPO) => pairLink({ key: key(letter), repo, site: '/?phone' });
const keyNow = (page) => page.evaluate(() => JSON.stringify({ ...localStorage }));

test('a link with another key asks first, and one for somewhere else changes nothing', async ({ page }) => {
  await page.route('https://api.github.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { etag: '"e"' }, body: '{"tree":[]}' }));
  await page.goto(link('a'));
  await started(page);
  await expect(page.locator('#toast')).toContainText('Paired with your Mac');
  const again = async (to) => { await page.goto('about:blank'); await page.goto(to); await started(page); };
  await again(link('b'));
  await expect(page.locator('.ask')).toContainText('Pair again with this link?');
  await page.locator('.ask [data-ask="no"]').click();
  expect(await keyNow(page)).toContain(key('a'));
  await again(link('b'));
  await page.locator('.ask [data-ask="yes"]').click();
  await expect(page.locator('#toast')).toContainText('Paired again.');
  expect(await keyNow(page)).toContain(key('b'));
  await again(link('c', 'someone/else'));
  await expect(page.locator('#toast')).toContainText('That link is not for your notes');
  expect(await keyNow(page)).toContain(key('b'));
});

test('a key GitHub turned down is said on the wall, with the way to Options', async ({ page }) => {
  await page.route('https://api.github.com/**', (r) => r.fulfill({ status: 401, contentType: 'application/json', body: '{}' }));
  await page.goto(link('a'));
  await started(page);
  const line = page.locator('#view-wall .paired-note');
  await expect(line).toContainText('GitHub turned the phone key down. Pair again', { timeout: 10_000 });
  await line.locator('button', { hasText: 'Open Options' }).click();
  await expect(page.locator('.sheet')).toContainText('This device');
});
