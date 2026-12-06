import { describe, expect, it } from 'vitest';
import { batchesOf, fromKeep, fromKeepFiles, isKeepFile, keepWords } from '../../ui/logic/keep-import.mjs';
import { findIn, matches, wordsOf } from '../../ui/logic/search.mjs';
import { escapeHtml, inline, pageHtml } from '../../ui/logic/markdown.mjs';
import { newId } from '../../ui/logic/ids.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const makeId = (d) => newId(d, () => 0);
const US = 1764684000000000; // 2025-12-02T14:00:00Z in microseconds

describe('keepWords', () => {
  it('title, text, links and labels', () => {
    expect(keepWords({ title: ' Shoot ', textContent: 'rooftop\r\nat dusk', annotations: [{ url: 'https://x.com', title: 'Ref' }, { url: 'ftp://no' }, null],
      labels: [{ name: 'Big Ideas!' }, { name: ' ' }, {}] })).toBe('Shoot\n\nrooftop\nat dusk\n\nRef: https://x.com\n\n#big-ideas');
  });
  it('a checklist becomes markdown checkboxes', () => {
    expect(keepWords({ listContent: [{ text: 'milk', isChecked: false }, { text: 'eggs\nlarge', isChecked: true }, { nope: 1 }] })).toBe('- [ ] milk\n- [x] eggs large');
  });
  it('a bare link and nothing else', () => {
    expect(keepWords({ annotations: [{ url: 'https://a.b' }] })).toBe('https://a.b');
    expect(keepWords({ textContent: 'x', annotations: [{ title: 'no url' }] })).toBe('x');
    expect(keepWords({ title: '', textContent: '  ', listContent: [] })).toBe('');
  });
});

describe('fromKeep', () => {
  it('a pinned note', () => {
    const s = fromKeep({ title: 'reel idea', textContent: 'cut to the loop', isPinned: true, createdTimestampUsec: US, userEditedTimestampUsec: US + 60_000_000 }, makeId);
    expect(s).toMatchObject({ from: 'keep', pinned: true, movedOn: '', shelf: 'Video', made: '2025-12-02T14:00:00.000Z', changed: '2025-12-02T14:01:00.000Z' });
  });
  it('an archived note comes in checked off and unpinned', () => {
    const s = fromKeep({ textContent: 'x', isArchived: true, isPinned: true, userEditedTimestampUsec: US }, makeId);
    expect(s).toMatchObject({ pinned: false, movedOn: '2025-12-02T14:00:00.000Z', made: '2025-12-02T14:00:00.000Z' });
  });
  it('no times at all', () => {
    expect(fromKeep({ textContent: 'x', createdTimestampUsec: 'bad' }, makeId).made).toBe('1970-01-01T00:00:00.000Z');
  });
  it('skips the bin, empty notes, non-notes and bad ids', () => {
    expect(fromKeep({ textContent: 'x', isTrashed: true }, makeId)).toBe(null);
    expect(fromKeep({ textContent: '' }, makeId)).toBe(null);
    expect(fromKeep(null, makeId)).toBe(null);
    expect(fromKeep('text', makeId)).toBe(null);
    expect(fromKeep({ textContent: 'x' }, () => 'bad')).toBe(null);
  });
  it('many files: json notes in, everything else skipped', () => {
    const files = [{ name: 'a.json', text: JSON.stringify({ textContent: 'one' }) }, { name: 'a.html', text: '<p>' }, { name: 'b.json', text: '{oops' },
      { name: 'c.JSON', text: JSON.stringify({ textContent: 'two', isTrashed: true }) }, null];
    const got = fromKeepFiles(files, makeId);
    expect(got.scraps.map((s) => s.text)).toEqual(['one']);
    expect(got.skipped).toBe(4);
    expect(fromKeepFiles(undefined, makeId)).toEqual({ scraps: [], skipped: 0 });
  });
});

describe('search', () => {
  const s = tidy({ id: '20261202-140000-aaaa', text: 'Café shoot', shelf: 'Shoots & looks', became: ['video'], becameNote: 'Reel #4' });
  it('every word must be there, accents and capitals aside', () => {
    expect(matches(s, 'cafe SHOOT')).toBe(true);
    expect(matches(s, 'video reel')).toBe(true);
    expect(matches(s, 'looks')).toBe(true);
    expect(matches(s, 'cafe banana')).toBe(false);
  });
  it('no words match everything', () => {
    expect(matches(s, '  ')).toBe(true);
    expect(wordsOf(null)).toEqual([]);
    expect(findIn([s], 'nope')).toEqual([]);
    expect(findIn(undefined, 'x')).toEqual([]);
  });
});

describe('markdown', () => {
  it('escapes everything first', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
    expect(escapeHtml(null)).toBe('');
    expect(pageHtml('<script>alert(1)</script>')).toBe('<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
  });
  it('italic with one star, as most notes apps write it, never confused with bold, a bullet or a sum', () => {
    expect(inline('a *word* and *two words*.')).toBe('a <em>word</em> and <em>two words</em>.');
    expect(inline('*start* and ***both***')).toBe('<em>start</em> and <em><strong>both</strong></em>');
    expect(inline('2 * 3 * 4')).toBe('2 * 3 * 4');
    expect(inline('a*b*c')).toBe('a*b*c');
    expect(inline('**bold**')).toBe('<strong>bold</strong>');
    expect(pageHtml('* item with *em*')).toBe('<ul><li>item with <em>em</em></li></ul>');
  });
  it('bold, italic and safe links', () => {
    expect(inline('**b** and _i_ [x](https://a.b) [y](javascript:x)')).toBe('<strong>b</strong> and <em>i</em> <a href="https://a.b" target="_blank" rel="noopener">x</a> [y](javascript:x)');
    expect(inline('snake_case_word')).toBe('snake_case_word');
  });
  it('headings, lists, checkboxes and paragraphs', () => {
    const html = pageHtml('# Title\nline one\nline two\n\n- a\n- [x] b\n- [ ] c\n1. first\n2) second\nafter\n### Small');
    expect(html).toBe('<h2>Title</h2><p>line one<br>line two</p><ul><li>a</li><li class="done">b</li><li class="todo">c</li></ul><ol><li>first</li><li>second</li></ol><p>after</p><h4>Small</h4>');
  });
  it('empty words are an empty page', () => {
    expect(pageHtml('')).toBe('');
    expect(pageHtml(undefined)).toBe('');
    expect(pageHtml('- a')).toBe('<ul><li>a</li></ul>');
  });
});

describe('a whole Takeout folder at once', () => {
  const many = (n, text = 'a note') => Array.from({ length: n }, (_, i) => ({ id: String(i), text }));
  it('goes in batches of at most 150 scraps, in order', () => {
    const b = batchesOf(many(1162));
    expect(b.map((x) => x.length)).toEqual([150, 150, 150, 150, 150, 150, 150, 112]);
    expect(b.flat().map((s) => s.id)).toEqual(many(1162).map((s) => s.id));
    expect(batchesOf(many(150)).length).toBe(1);
    expect(batchesOf(many(151)).length).toBe(2);
  });
  it('a batch also stops at about 1.5 million letters, so one request stays well under the engine\'s 6 MB', () => {
    const b = batchesOf(many(10, 'x'.repeat(400_000)));
    expect(b.map((x) => x.length)).toEqual([3, 3, 3, 1]);
    expect(batchesOf(many(2, 'x'.repeat(5_000_000))).map((x) => x.length)).toEqual([1, 1]);
    expect(batchesOf(many(4, 'ab'), { most: 10, bytes: 803 }).map((x) => x.length)).toEqual([1, 1, 1, 1]);
    expect(batchesOf(many(4, 'ab'), { most: 10, bytes: 804 }).map((x) => x.length)).toEqual([2, 2]);
  });
  it('nothing, or odd scraps', () => {
    expect(batchesOf([])).toEqual([]);
    expect(batchesOf(undefined)).toEqual([]);
    expect(batchesOf([null, {}]).map((x) => x.length)).toEqual([2]);
    expect(batchesOf([{}, { text: null }], { bytes: 800 }).map((x) => x.length)).toEqual([2]); // no words weigh nothing
  });
  it('only the .json files are read', () => {
    expect(isKeepFile('Shot list.json')).toBe(true);
    expect(isKeepFile('NOTE.JSON')).toBe(true);
    expect(isKeepFile('Shot list.html')).toBe(false);
    expect(isKeepFile('photo.jpg')).toBe(false);
    expect(isKeepFile('json')).toBe(false);
    expect(isKeepFile('Note.json.html')).toBe(false);
    expect(isKeepFile(undefined)).toBe(false);
  });
});
