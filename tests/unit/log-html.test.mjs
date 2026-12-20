// A PAGE'S LOG, DRAWN (handoff item 8B; the 03-page-log mockup). Made-up pages only.
import { describe, it, expect } from 'vitest';
import { addBarHtml, logHtml, cardLogButtonHtml, cardLogFormHtml, PAGE_BAR, PROJECT_BAR } from '../../ui/logic/log-html.mjs';
import { addUpdate } from '../../ui/logic/page-log.mjs';
import { scrapHtml } from '../../ui/logic/scrap-html.mjs';
import { cardHtml } from '../../ui/logic/card-html.mjs';
import { icon } from '../../ui/logic/icons.mjs';

const ID = '20261207-091200-abcd';
const AT = new Date(Date.UTC(2026, 11, 7, 14, 12));
const page = (text, over = {}) => ({ id: ID, kind: 'page', shelf: 'Apps', text, made: AT.toISOString(), changed: AT.toISOString(), became: [], files: [], ...over });
let text = addUpdate('Plan\nWords', { words: 'Started as a note: Plan', app: true }, new Date(Date.UTC(2026, 11, 1)), 0);
text = addUpdate(text, { words: 'First <sketch>', files: [`${ID}-1-sketch.jpg`, `${ID}-2-list.txt`] }, AT, 300);

describe('addBarHtml', () => {
  it('a box to type in, the clip with its hidden picker, the plus that keeps it, and room for picked files', () => {
    const html = addBarHtml();
    expect(html).toContain('<textarea id="log-words" class="log-words" rows="1" placeholder="Add an update/context"');
    expect(html).toContain(`data-log="clip" aria-label="Add a photo or file to the update">${icon('attach', 18)}</button>`);
    expect(html).toContain('<input type="file" class="log-file-pick" multiple hidden');
    expect(html).toContain('<button type="submit" class="log-go" aria-label="Keep the update">');
    expect(html).toContain('<span class="log-picked"></span>');
  });
});

describe('logHtml', () => {
  it('heads with the count, then the bar, then each update newest first', () => {
    const html = logHtml(page(text));
    expect(html).toContain('<h3 class="sh">Log · 1 update</h3>');
    expect(html.indexOf('log-add')).toBeLessThan(html.indexOf('log-list'));
    expect(html.indexOf('7 Dec · 9:12')).toBeLessThan(html.indexOf('1 Dec · 0:00'));
  });
  it('his update: date with its x, words in a box he can change, photo whole, file as a chip', () => {
    const html = logHtml(page(text));
    expect(html).toContain(`<li class="log-entry"><div class="log-head"><p class="log-when">7 Dec · 9:12</p><button type="button" class="log-drop" data-log="drop" data-entry="0" aria-label="Remove the update from 7 Dec · 9:12">${icon('close', 14)}</button></div><textarea class="log-text" data-entry="0" rows="1" aria-label="Update from 7 Dec · 9:12" placeholder="No words">First &lt;sketch&gt;</textarea>`);
    expect(html).toContain(`<img data-file="${ID}-1-sketch.jpg" alt="sketch.jpg">`);
    expect(html).toContain(`class="file-open log-file" data-file="${ID}-2-list.txt"`);
    expect(html).not.toContain('Sure?');
  });
  it("the app's line sits on a solid dot; he can type on it and x it out too (Starky, 2026-12-12)", () => {
    const html = logHtml(page(text));
    expect(html).toContain(`<li class="log-entry app"><div class="log-head"><p class="log-when">1 Dec · 0:00</p><button type="button" class="log-drop" data-log="drop" data-entry="1" aria-label="Remove the update from 1 Dec · 0:00">${icon('close', 14)}</button></div><textarea class="log-text" data-entry="1" rows="1" aria-label="Update from 1 Dec · 0:00" placeholder="Add your words">Started as a note: Plan</textarea></li>`);
  });
  it('a Next phase line is a box with its words in it', () => {
    const next = addUpdate('Plan', { words: 'Next phase: a shoot', app: true }, AT, 0);
    expect(logHtml(page(next))).toContain('placeholder="Add your words">Next phase: a shoot</textarea>');
  });
  it('an empty log: no updates, no list; nothing at all for nothing', () => {
    const html = logHtml(page('Plan'));
    expect(html).toContain('Log · 0 updates');
    expect(html).not.toContain('log-list');
    expect(logHtml(undefined)).toContain('Log · 0 updates');
    expect(logHtml(page(addUpdate('', { words: 'a' }, AT, 0) + addUpdate('', { words: 'b' }, AT, 0).replace('## Log\n\n', '')))).toContain('Log · 2 updates');
  });
});

describe('the log in the open page, and on its card', () => {
  it('a page shows its writing and its log side by side; its box holds only the writing', () => {
    const html = scrapHtml(page(text));
    expect(html).toContain('<div class="page-cols"><div class="page-main">');
    expect(html).toContain('<aside class="page-log" aria-label="Log">');
    // Written as it looks (ui/components/page-words.js): one line each, and nothing of the log.
    expect(html).toContain('aria-label="The words" data-empty="Write as much or as little as you like."><div class="ln" data-kind="p" data-mark="">Plan</div><div class="ln" data-kind="p" data-mark="">Words</div></page-words>');
    expect(html).toContain('<span> · 2 words</span>');
    expect(/<page-words[\s\S]*<\/page-words>/.exec(html)[0]).not.toContain('Started as a note'); // the log stays out of the words
  });
  it('a note has no log', () => {
    expect(scrapHtml({ ...page('x'), kind: 'note' })).not.toContain('page-log');
  });
  it("the page's card: its writing, its count of updates, and the ring plus", () => {
    const html = cardHtml(page(text), AT.getTime());
    expect(html).toContain('Page · 1 update');
    expect(html).not.toContain('Started as a note');
    expect(html).toContain(`<button type="button" class="card-log-add" data-log-add="${ID}" aria-label="Add an update or context to this page">`);
    expect(cardHtml(page('Plan\nWords'), AT.getTime())).toContain('Page · 2 words');
    expect(cardHtml(page(addUpdate('a', { words: 'x' }, AT, 0)), AT.getTime())).toContain('Page · 1 update');
    expect(cardHtml(page(addUpdate('a', { words: 'x' }, AT, 0) + '\n### 2026-12-08 10:00 (+00:00)\ny'), AT.getTime())).toContain('Page · 2 updates');
  });
  it('only a page has the ring plus; its line has the clip and a hidden picker', () => {
    expect(cardLogButtonHtml({ id: ID, kind: 'note' })).toBe('');
    expect(cardLogButtonHtml(undefined)).toBe('');
    expect(cardLogFormHtml()).toContain('class="card-log-words" rows="1" placeholder="Add an update/context"');
    expect(cardLogFormHtml()).toContain('data-card-log="clip"');
    expect(cardLogFormHtml()).toContain('class="card-log-pick" multiple hidden');
  });
});

describe('the two update bars (handoff 16)', () => {
  it('a bar says what it adds to, escaped', () => {
    expect(addBarHtml('log-words', PAGE_BAR)).toContain('placeholder="Add an update to this page"');
    expect(addBarHtml('plog-words', PROJECT_BAR)).toContain('aria-label="Add a project update"');
    expect(addBarHtml('x', '<b>')).not.toContain('<b>');
  });
  it('by default, as before', () => expect(addBarHtml()).toContain('placeholder="Add an update/context"'));
  it('a page docked in a project names its bar; elsewhere it stays', () => {
    const page = { id: '20261201-090000-page', kind: 'page', made: '2026-12-01T09:00:00.000Z', changed: '2026-12-01T09:00:00.000Z', shelf: 'Video', title: 'A made-up page', text: 'Made-up', became: [], files: [], captions: {} };
    // A page with no updates shows its bar once Update is pressed (handoff 22: logOn).
    expect(scrapHtml(page, { docked: true, scraps: [], logOn: true })).toContain('placeholder="Add an update to this page"');
    expect(scrapHtml(page, { scraps: [], logOn: true })).toContain('placeholder="Add an update/context"');
    expect(scrapHtml(page, { docked: true, scraps: [] })).not.toContain('log-add');
    expect(logHtml(page, { bar: PAGE_BAR })).toContain('Add an update to this page');
  });
});
