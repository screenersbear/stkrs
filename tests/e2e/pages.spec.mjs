// LONG PAGES: a 2,000-word page syncs whole between the Mac and the phone; every kind grows into a page; the writing
// tools type plain markdown.
import { test, expect } from '@playwright/test';
import { pairLink } from '../../ui/logic/pair.mjs';
import { readScrap } from '../../ui/logic/scrap-format.mjs';
import { watch } from './_helpers.mjs';

const KEY = `github_pat_${'A'.repeat(70)}`;
const REPO = 'screenersbear/rounds-data';
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
// A page is written as it looks (ui/components/page-words.js); its value is still the page's markdown.
const valueOf = (words) => words.evaluate((el) => el.value);

const longPage = () => `# Manifesto\n${Array.from({ length: 230 }, (_, i) => `${i % 25 === 0 ? `## Part ${i / 25 + 1}\n` : ''}Line ${i}: photographs should feel like *moments* from **stories** already unfolding.`).join('\n')}\n\n- [ ] send it`;

test('a 2,000-word page: from the Mac to the phone and back with every word the same, under a name he can read', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  const text = longPage();
  expect(text.split(/\s+/).length).toBeGreaterThan(2000);
  const file = `---\nid: 20261205-090000-pgpg\nmade: 2026-12-05T09:00:00.000Z\nchanged: 2026-12-05T09:00:00.000Z\nkind: page\nshelf: "Writing: long"\nsorted_by: you\nfrom: mac\n---\n${text}\n`;
  const sent = [];
  await page.route('https://api.github.com/**', async (route) => {
    const req = route.request();
    const url = req.url();
    if (req.method() === 'PUT') {
      sent.push({ url, body: JSON.parse(req.postData()) });
      return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ content: { sha: `s${sent.length}` } }) });
    }
    if (url.includes('/git/trees/main')) {
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { etag: '"t1"' },
        body: JSON.stringify({ tree: [{ path: 'stkrs/scraps/Manifesto 20261205-090000-pgpg.md', sha: 'pg1', type: 'blob' }] }) });
    }
    if (url.includes('/git/blobs/pg1')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: b64(file) }) });
    return route.fulfill({ status: 404, body: '{}' });
  });
  await page.goto(pairLink({ key: KEY, repo: REPO, site: `${baseURL}/?phone` }).replace(`${baseURL}`, ''));
  const card = page.locator('#view-wall .card', { hasText: 'Manifesto' });
  await expect(card).toBeVisible({ timeout: 10_000 });
  await expect(card).toHaveAttribute('data-shelf', 'Writing: long');
  await card.locator('.card-open').click();
  // Opened on the phone, it is already set as it looks (no read mode, Starky 2026-12-12): headings big, no marks.
  await expect(page.locator('.sheet #words .ln[data-kind="h2"]').first()).toHaveText('Part 1');
  await expect(page.locator('[data-act="read"]')).toHaveCount(0);
  const words = page.locator('.sheet #words');
  await expect.poll(() => valueOf(words)).toBe(text);
  // The words grow with the page: the sheet scrolls, never a little box inside it.
  expect(await words.evaluate((el) => el.scrollHeight <= el.clientHeight + 2)).toBe(true);
  // The caret to the very end (Cmd+End does not move it in a Mac browser, so the words went in at the start).
  await words.evaluate((el) => el.toEnd());
  await words.pressSequentially(' and more');
  await expect.poll(() => sent.length, { timeout: 10_000 }).toBeGreaterThan(0);
  const last = sent.at(-1);
  expect(last.url).toContain('/contents/stkrs/scraps/Manifesto%2020261205-090000-pgpg.md');
  const back = readScrap(Buffer.from(last.body.content, 'base64').toString('utf8'));
  expect(back.text).toBe(text.replace(/send it$/, 'send it and more'));
  expect(back).toMatchObject({ id: '20261205-090000-pgpg', kind: 'page', shelf: 'Writing: long', sortedBy: 'you', from: 'mac' });
  expect(problems).toEqual([]);
});

test('every kind grows into a page, and the writing tools type plain markdown', async ({ page, baseURL }) => {
  const problems = watch(page, new URL(baseURL).origin);
  await page.goto('/');
  const kinds = [['Grow line test', 'Grow line test'], ['Grow points test\n- fog\n- neon', 'Grow points test\n- fog\n- neon']];
  for (const [jot, text] of kinds) {
    await page.locator('#capture-text').fill(jot);
    await page.locator('#capture .capture-go').click();
    await page.locator('.ask [data-ask="no"]').click(); // no title for this one
    await page.locator('#view-wall .card', { hasText: text.split('\n')[0] }).locator('.card-open').click();
    await page.locator('[data-act="grow"]').click(); // asks first, in the popup
    await page.locator('.ask [data-ask="yes"]').click();
    await expect(page.locator('.sheet .about b')).toHaveText('A page');
    await expect.poll(() => valueOf(page.locator('.sheet #words'))).toBe(text);
    await page.locator('[data-act="close"]').click();
  }
  await page.locator('#capture .jot-list').click();
  await page.locator('#capture-text').fill('○ Grow checklist test\n○ tape'); // every line has its ring, the first too
  await page.locator('#capture .capture-go').click();
  await page.locator('.ask [data-ask="no"]').click(); // no title for this one
  await page.locator('#view-wall .card', { hasText: 'Grow checklist test' }).locator('.card-open').click();
  await page.locator('[data-act="grow"]').click(); // asks first, in the popup
  await page.locator('.ask [data-ask="yes"]').click();
  const words = page.locator('.sheet #words');
  await expect.poll(() => valueOf(words)).toBe('- [ ] Grow checklist test\n- [ ] tape');
  await words.evaluate((el) => el.toEnd());
  await page.locator('.write-tool[data-tool="heading"]').click();
  await expect.poll(() => valueOf(words)).toBe('- [ ] Grow checklist test\n## tape');
  await page.locator('.write-tool[data-tool="checkbox"]').click();
  await expect.poll(() => valueOf(words)).toBe('- [ ] Grow checklist test\n- [ ] tape');
  await words.evaluate((el) => { // "Grow" picked
    const range = document.createRange();
    range.setStart(el.firstChild.firstChild, 0);
    range.setEnd(el.firstChild.firstChild, 4);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
  });
  await page.locator('.write-tool[data-tool="bold"]').click();
  await page.locator('.write-tool[data-tool="italic"]').click();
  await expect.poll(() => valueOf(words)).toBe('- [ ] ***Grow*** checklist test\n- [ ] tape');
  await expect(words).toBeFocused();
  expect(problems).toEqual([]);
});
