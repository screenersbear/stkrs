// SHARING A NOTE, the layout half: how words and photos are laid out on a card or a PDF page, the PDF's bytes,
// the share popup and the read-only copy, and free file names (split from share.test.mjs). Made-up notes only.
import { describe, it, expect } from 'vitest';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { PARTS } from '../../ui/logic/share-note.mjs';
import { blocksOf, fitInside, fitLines, keepTogether, paginate, plainInline, wrapLines } from '../../ui/logic/share-layout.mjs';
import { A4, pdfOf } from '../../ui/logic/pdf-bytes.mjs';
import { GOES, SHARE_PARTS, SHARE_WAYS, readHtml, readyTitle, readyWords, waysTitle } from '../../ui/logic/share-html.mjs';
import { askHtml, picksHtml } from '../../ui/logic/ask-html.mjs';
import { actionsHtml, headHtml } from '../../ui/logic/scrap-html.mjs';
import { freeName } from '../../engine/logic/free-name.mjs';

const ID = '20261212-101500-abcd';
const PDF = `${ID}-2-call-sheet.pdf`;
const scrap = (over = {}) => tidy({ id: ID, made: '2026-12-12T10:15:00.000Z', text: 'Made-up beach shoot\nBring the long lens', ...over });
const measure = (t) => t.length * 10; // every letter 10 wide

describe('plainInline', () => {
  it('takes off bold, italic and link marks', () => {
    expect(plainInline('**big** and *soft* and _quiet_ [site](https://example.com)')).toBe('big and soft and quiet site');
  });
  it('leaves other words, and nothing, alone', () => {
    expect(plainInline('2 * 3 = 6')).toBe('2 * 3 = 6');
    expect(plainInline(undefined)).toBe('');
  });
});

describe('blocksOf', () => {
  it('reads headings, lines, items, points and gaps', () => {
    expect(blocksOf('# Plan\nIntro **line**\n\n\n- [ ] tripod\n  spare plate\n- [x] film\n- light\n2. second')).toEqual([
      { type: 'heading', text: 'Plan' },
      { type: 'line', text: 'Intro line' },
      { type: 'gap', text: '' },
      { type: 'item', text: 'tripod\nspare plate', done: false },
      { type: 'item', text: 'film', done: true },
      { type: 'point', text: 'light' },
      { type: 'point', text: 'second', mark: '2.' },
    ]);
  });
  it('leaves no gap at either end, and reads nothing as no blocks', () => {
    expect(blocksOf('\n\nhello\n\n')).toEqual([{ type: 'line', text: 'hello' }]);
    expect(blocksOf(undefined)).toEqual([]);
    expect(blocksOf('a\r\nb')).toHaveLength(2);
  });
});

describe('wrapLines', () => {
  it('fills each line as far as it fits', () => {
    expect(wrapLines('one two three four', 90, measure)).toEqual(['one two', 'three', 'four']);
  });
  it('keeps new lines and empty lines', () => {
    expect(wrapLines('a\n\nb', 100, measure)).toEqual(['a', '', 'b']);
  });
  it('cuts a word too wide for any line', () => {
    expect(wrapLines('hi abcdefghij', 40, measure)).toEqual(['hi', 'abcd', 'efgh', 'ij']);
    expect(wrapLines('abcdefghij end', 40, measure)).toEqual(['abcd', 'efgh', 'ij', 'end']);
  });
  it('gives one empty line for nothing', () => {
    expect(wrapLines(undefined, 50, measure)).toEqual(['']);
  });
});

describe('fitLines', () => {
  it('keeps lines that fit as they are', () => {
    expect(fitLines(['a', 'b'], 3, 100, measure)).toEqual(['a', 'b']);
  });
  it('ends the last kept line with … that still fits', () => {
    expect(fitLines(['abc', 'abcdefghi', 'more'], 2, 90, measure)).toEqual(['abc', 'abcdefgh…']);
  });
  it('keeps none when none may show', () => {
    expect(fitLines(['a', 'b'], 0, 100, measure)).toEqual([]);
  });
});

describe('paginate', () => {
  const row = (height, gap = false) => ({ height, gap });
  it('puts as many rows on a page as fit', () => {
    expect(paginate([row(40), row(40), row(40)], 100).map((p) => p.length)).toEqual([2, 1]);
  });
  it('never starts a page with a gap', () => {
    const pages = paginate([row(10, true), row(60), row(30, true), row(60)], 80);
    expect(pages.map((p) => p.map((r) => r.height))).toEqual([[60], [60]]);
  });
  it('gives a row taller than a page a page of its own', () => {
    expect(paginate([row(20), row(500), row(20)], 100).map((p) => p.length)).toEqual([1, 1, 1]);
  });
  it('gives one empty page for no rows', () => {
    expect(paginate([], 100)).toEqual([[]]);
  });
});

describe('keepTogether', () => {
  const drawn = [];
  const row = (h) => ({ height: h, draw: (ctx, x, y) => drawn.push([h, x, y]) });
  it("joins a block's lines into one row that draws each in turn", () => {
    const [one, ...rest] = keepTogether([row(10), row(20), row(30)]);
    expect(rest).toEqual([]);
    expect(one.height).toBe(60);
    one.draw(null, 5, 100);
    expect(drawn).toEqual([[10, 5, 100], [20, 5, 110], [30, 5, 130]]);
  });
  it('leaves one line, no lines, and too many lines as they are', () => {
    const single = [row(10)];
    expect(keepTogether(single)).toBe(single);
    expect(keepTogether([])).toEqual([]);
    expect(keepTogether([row(1), row(1), row(1)], 2)).toHaveLength(3);
  });
});

describe('fitInside', () => {
  it('keeps the shape inside the box', () => {
    expect(fitInside(2000, 1000, 1000, 1000)).toEqual({ width: 1000, height: 500 });
    expect(fitInside(1000, 2000, 1000, 1000)).toEqual({ width: 500, height: 1000 });
  });
  it('is nothing for a size that is not one', () => {
    expect(fitInside(0, 10, 10, 10)).toEqual({ width: 0, height: 0 });
    expect(fitInside(10, 10, NaN, 10)).toEqual({ width: 0, height: 0 });
  });
});

describe('pdfOf', () => {
  const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]);
  const text = (bytes) => Array.from(bytes, (b) => String.fromCharCode(b)).join('');
  it('makes a PDF with one A4 page per picture', () => {
    const out = text(pdfOf([{ jpeg, width: 1240, height: 1754 }, { jpeg, width: 1240, height: 1754 }]));
    expect(out.startsWith('%PDF-1.4')).toBe(true);
    expect(out.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(out).toContain('/Count 2');
    expect(out).toContain(`/MediaBox [0 0 ${A4.width.toFixed(2)} ${A4.height.toFixed(2)}]`);
    expect(out).toContain('/Filter /DCTDecode /Length 4');
  });
  it('points the cross-reference at every object', () => {
    const out = text(pdfOf([{ jpeg, width: 10, height: 10 }], { width: 100, height: 200 }));
    const start = Number(/startxref\n(\d+)/.exec(out)[1]);
    expect(out.slice(start, start + 4)).toBe('xref');
    const rows = out.slice(start).split('\n').slice(3, 8);
    rows.forEach((r, i) => expect(out.slice(Number(r.slice(0, 10)), Number(r.slice(0, 10)) + 8)).toBe(`${i + 1} 0 obj\n`));
    expect(out).toContain('/MediaBox [0 0 100.00 200.00]');
  });
  it('turns down no pages or a page without its picture', () => {
    expect(() => pdfOf([])).toThrow('at least one page');
    expect(() => pdfOf(null)).toThrow('at least one page');
    expect(() => pdfOf([{ jpeg: new Uint8Array(), width: 1, height: 1 }])).toThrow('its picture');
    expect(() => pdfOf([{ jpeg, width: 0, height: 1 }])).toThrow('its picture');
    expect(() => pdfOf([null])).toThrow('its picture');
  });
});

describe('the share popup and the read-only copy', () => {
  it('offers PDF, Card and Link', () => {
    expect(SHARE_WAYS.map((w) => w.id)).toEqual(['pdf', 'card', 'link']);
    expect(SHARE_PARTS.map((w) => w.id)).toEqual(PARTS);
    expect(SHARE_PARTS.map((w) => w.label)).toEqual(['Page + log', 'Just the page', 'Just the log']);
  });
  it('titles the second popup by what goes', () => {
    expect(waysTitle('both')).toBe('Share the page and its log');
    expect(waysTitle('page')).toBe('Share just the page');
    expect(waysTitle('log')).toBe('Share just the log');
    expect(waysTitle('')).toBe('Share this note');
    expect(waysTitle(undefined)).toBe('Share this note');
    expect(readyTitle('pdf', 3)).toBe('Your PDF is ready');
    expect(readyTitle('card', 1)).toBe('Your card is ready');
    expect(readyTitle('card', 3)).toBe('Your 3 cards are ready');
    expect(readyWords('pdf', 1, 'Go.')).toBe('1 page. Go.');
    expect(readyWords('pdf', 2, 'Go.')).toBe('2 pages. Go.');
    expect(readyWords('card', 1, 'Go.')).toBe('Go.');
    expect(readyWords('card', 3, 'Go.')).toMatch(/^It did not fit on one card, so it is a set to swipe through.* Go\.$/);
    expect(Object.keys(GOES)).toEqual(['sheet', 'mac', 'download']);
  });
  it('draws the picks as big choices, and no yes button when told', () => {
    const html = askHtml({ title: 'Share this note', picks: SHARE_WAYS, yes: '' });
    expect(html).toContain('data-ask-pick="pdf"');
    expect(html).not.toContain('data-ask="yes"');
    expect(picksHtml(null)).toBe('');
    expect(picksHtml([{ id: 'x', label: 'X' }])).not.toContain('<span>');
  });
  it('shows a picture made just now above the title', () => {
    expect(askHtml({ title: 'Ready', picture: 'blob:abc' })).toContain('<img class="ask-photo ask-picture" src="blob:abc"');
  });
  it('puts Share in the row of buttons at the bottom, not at the top (his ask)', () => {
    expect(actionsHtml(scrap())).toContain('data-act="share" aria-label="Share"');
    expect(headHtml(scrap())).not.toContain('data-act="share"');
  });
  it('shows the shared note read only, escaped', () => {
    const html = readHtml({ title: '<b>Pier</b>', words: '- [ ] tripod', kind: 'list', shelf: 'Shoots', day: '2026-12-12', photos: [] });
    expect(html).toContain('&lt;b&gt;Pier&lt;/b&gt;');
    expect(html).toContain('12 December 2026');
    expect(html).toContain('class="todo"');
    expect(html).toContain('<span class="read-dot" style="background:#6B7780">'); // a shelf of his own: the grey dot
  });
  it('leaves out the day and the words when there are none', () => {
    const html = readHtml({ title: 'Pier', words: '', kind: 'note', shelf: 'Ideas', day: '', photos: [] });
    expect(html).not.toContain('read-day');
    expect(html).not.toContain('read-words');
  });
  it('says so when the link has no note in it', () => {
    expect(readHtml(null)).toContain('no note in it');
  });
});

describe('freeName', () => {
  it('keeps the name when it is free, else adds a number', () => {
    expect(freeName('Pier.pdf', () => false)).toBe('Pier.pdf');
    const taken = new Set(['Pier.pdf', 'Pier 2.pdf']);
    expect(freeName('Pier.pdf', (n) => taken.has(n))).toBe('Pier 3.pdf');
  });
  it('copes with no ending, nothing, and every number taken', () => {
    expect(freeName('Pier', () => false)).toBe('Pier');
    expect(freeName(undefined, () => false)).toBe('STKRS');
    expect(freeName('Pier.jpg', () => true)).toMatch(/^Pier \d+\.jpg$/);
  });
});
