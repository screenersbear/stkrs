import './_clock.mjs';
import { describe, expect, it } from 'vitest';
import { MOST_ITEMS, MOST_LETTERS, MOST_LINES, cardHtml, columnsFor, contentsOf, footOf, labelOfCard, numbersOf, onlyPoints, openingOf, shortestColumn } from '../../ui/logic/card-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { icon } from '../../ui/logic/icons.mjs';

const NOW = Date.parse('2026-12-02T15:00:00Z');
const mk = (extra = {}) => tidy({ id: '20261202-140001-aaaa', made: '2026-12-01T10:00:00.000Z', changed: '2026-12-02T14:59:30.000Z', shelf: 'Video', text: 'Reel\nmore words', ...extra });
const lines = (n, word = 'line') => Array.from({ length: n }, (_, i) => `${word} ${i + 1}`).join('\n');

describe('openingOf: the words after the title', () => {
  it('plain lines, without markdown marks', () => {
    expect(openingOf('# Title\n## Sub\n> quoted\n**bold** and _em_ `code`')).toEqual({ lines: ['Sub', 'quoted', 'bold and em code'], cut: false });
    expect(openingOf('Title\n\n  \nnext')).toEqual({ lines: ['next'], cut: false });
  });
  it('nothing after the title, or nothing at all', () => {
    expect(openingOf('Only a title')).toEqual({ lines: [], cut: false });
    expect(openingOf('')).toEqual({ lines: [], cut: false });
    expect(openingOf(null)).toEqual({ lines: [], cut: false });
  });
  it('at most five lines: exactly five is whole, six is cut', () => {
    expect(MOST_LINES).toBe(5);
    expect(openingOf(`T\n${lines(5)}`)).toEqual({ lines: lines(5).split('\n'), cut: false });
    const six = openingOf(`T\n${lines(6)}`);
    expect(six.lines).toHaveLength(5);
    expect(six.cut).toBe(true);
  });
  it('at most 220 letters: the line that goes over ends in dots', () => {
    expect(MOST_LETTERS).toBe(220);
    const exact = openingOf(`T\n${'a'.repeat(220)}`);
    expect(exact).toEqual({ lines: ['a'.repeat(220)], cut: false });
    const over = openingOf(`T\n${'a'.repeat(200)}\nbbbbbbbbbb bbbbbbbbbbbbbbbbbbbb`);
    expect(over.cut).toBe(true);
    expect(over.lines[1]).toBe('bbbbbbbbbb bbbbbbbbb…');
    expect(openingOf(`T\n${'a'.repeat(230)}`).lines[0]).toBe(`${'a'.repeat(220)}…`);
    expect(openingOf(`T\n${'a'.repeat(220)}\nb`).lines).toEqual(['a'.repeat(220), '…']);
  });
});

describe('footOf: the small grey line', () => {
  it('a checklist: how many are done, and how many more past six', () => {
    expect(footOf(mk({ kind: 'list', text: 'Kit\n- [x] tape\n- [ ] gels\n- [ ] c' }), NOW)).toBe('1 of 3 done');
    const long = `Kit\n${Array.from({ length: 21 }, (_, i) => `- [${i < 2 ? 'x' : ' '}] ${i}`).join('\n')}`;
    expect(footOf(mk({ kind: 'list', text: long }), NOW)).toBe('2 of 21 done, and 13 more');
    const six = `Kit\n${Array.from({ length: 6 }, (_, i) => `- [ ] ${i}`).join('\n')}`;
    expect(footOf(mk({ kind: 'list', text: six }), NOW)).toBe('0 of 6 done');
  });
  it('points: how many, one point, and how many more', () => {
    expect(MOST_ITEMS).toBe(6);
    expect(footOf(mk({ kind: 'points', text: 'Looks\n- a\n- b\n- c\n- d' }), NOW)).toBe('4 points');
    expect(footOf(mk({ kind: 'points', text: 'Looks\n- a' }), NOW)).toBe('1 point');
    expect(footOf(mk({ kind: 'points', text: `Looks\n${Array.from({ length: 13 }, (_, i) => `- ${i}`).join('\n')}` }), NOW)).toBe('13 points, and 7 more');
  });
  it('a page: its length in words', () => {
    expect(footOf(mk({ kind: 'page', text: 'One two three' }), NOW)).toBe('Page · 3 words');
    expect(footOf(mk({ kind: 'page', text: 'One' }), NOW)).toBe('Page · 1 word');
    expect(footOf(mk({ kind: 'page', text: '' }), NOW)).toBe('Page · 0 words');
    expect(footOf({ kind: 'page' }, NOW)).toBe('Page · 0 words');
  });
  it('a page Grow made says so, and its card names the note it grew from', () => {
    const page = mk({ kind: 'page', text: 'One two', grewFrom: '20261202-140000-n0te' });
    expect(footOf(page, NOW)).toBe('Page · grew from a note');
    expect(cardHtml(page, NOW)).toContain('data-shelf="Video" style="--shelf: #6B3FD9; --shelf-wash: #ECE6FA" data-grew="20261202-140000-n0te">');
    expect(cardHtml(mk({ kind: 'page', text: 'x' }), NOW)).not.toContain('data-grew');
  });
  it('a checklist or points with nothing in them fall back to what it became, or today', () => {
    expect(footOf(mk({ kind: 'list', text: 'just a title', became: ['client job'] }), NOW)).toBe('to a client job');
    expect(footOf(mk({ kind: 'points', text: 'no bullets' }), NOW)).toBe('today');
    expect(footOf(mk({ became: ['zine'] }), NOW)).toBe('to zine');
  });
  it('today, across midnight, and bad dates', () => {
    // Local times, so it reads the same in any time zone (it failed on this Mac in New York, where 01:00 UTC is the day before).
    expect(footOf(mk({ changed: new Date(2026, 11, 2, 1).toISOString() }), new Date(2026, 11, 2, 15).getTime())).toBe('today');
    expect(footOf(mk({ changed: '2026-12-01T23:00:00.000Z' }), Date.parse('2026-12-02T23:00:00'))).toBe('');
    expect(footOf({ ...mk(), changed: 'nope', became: undefined })).toBe('');
  });
});

describe('contentsOf: what the card shows', () => {
  it('a checklist: each item left to do as a dot, nothing to press (the card opens; ticking is done inside)', () => {
    const html = contentsOf(mk({ kind: 'list', shelf: 'Clients & calls', text: 'T\n- [ ] ask <tax>\n- [x] usage' }));
    expect(html.startsWith('<ul class="card-items">')).toBe(true);
    expect(html).toContain('<li class="item"><svg');
    expect(html).toContain('<span>ask &lt;tax&gt;</span></li>');
    expect(html).not.toContain('<button');
    expect(html).not.toContain('data-tick');
    expect(html).not.toContain('usage');
    expect(html).toContain('stroke="#A1062A" stroke-width="1.5"');
    expect(html.match(/<li class="item">/g)).toHaveLength(1);
  });
  it('a checklist with everything done shows no items (the foot says so)', () => {
    const scrap = mk({ kind: 'list', text: 'T\n- [x] a\n- [x] b' });
    expect(contentsOf(scrap)).toBe('');
    expect(footOf(scrap)).toBe('2 of 2 done');
  });
  it('the foot\'s "more" counts only the items left to do', () => {
    const text = `T\n${Array.from({ length: 14 }, (_, i) => `- [ ] ${i}`).join('\n')}\n${Array.from({ length: 5 }, (_, i) => `- [x] d${i}`).join('\n')}`;
    expect(footOf(mk({ kind: 'list', text }))).toBe('5 of 19 done, and 8 more');
    expect(footOf(mk({ kind: 'list', text: 'T\n- [x] a\n- [ ] b' }))).toBe('1 of 2 done');
  });
  it('a checklist past six items shows six', () => {
    const text = `T\n${Array.from({ length: 15 }, (_, i) => `- [ ] ${i}`).join('\n')}`;
    expect(contentsOf(mk({ kind: 'list', text })).match(/<li class="item">/g)).toHaveLength(6);
  });
  it('points: every bullet, nothing to tick, at most six', () => {
    const html = contentsOf(mk({ kind: 'points', text: 'Looks\n- red <hot>\n- blue' }));
    expect(html).toBe('<ul class="card-points"><li>red &lt;hot&gt;</li><li>blue</li></ul>');
    const many = `T\n${Array.from({ length: 14 }, (_, i) => `- ${i}`).join('\n')}`;
    expect(contentsOf(mk({ kind: 'points', text: many })).match(/<li>/g)).toHaveLength(6);
  });
  it('a line or a page: its opening lines; nothing when only a title', () => {
    expect(contentsOf(mk({ text: 'Reel\nmore <words>\nand more' }))).toBe('<p class="card-body">more &lt;words&gt;<br>and more</p>');
    expect(contentsOf(mk({ kind: 'page', text: '# Manifesto\nOne **line**.' }))).toBe('<p class="card-body">One line.</p>');
    expect(contentsOf(mk({ text: 'Only a title' }))).toBe('');
  });
  it('a checklist or points with no items left show their words instead', () => {
    expect(contentsOf(mk({ kind: 'list', text: 'Kit\ntape' }))).toBe('<p class="card-body">tape</p>');
    expect(contentsOf(mk({ kind: 'points', text: 'Kit\ntape' }))).toBe('<p class="card-body">tape</p>');
  });
});

describe('cardHtml: one card', () => {
  it('its dot and shelf, the title as the button that opens it, the contents, the foot', () => {
    const card = cardHtml(mk({ text: '<b>Reel</b> & more\nsecond' }), NOW);
    expect(card.startsWith('<article class="card" data-id="20261202-140001-aaaa" data-shelf="Video" style="--shelf: #6B3FD9; --shelf-wash: #ECE6FA"><p class="card-top">')).toBe(true); // washed in its shelf color (handoff 9A)
    expect(card).toContain('fill="#6B3FD9"');
    expect(card).toContain('<span>Video</span><button type="button" class="ring-btn card-pin"');
    expect(card).toContain('<h3 class="card-title" data-want="l" data-size="l"><button type="button" class="card-open" data-open="20261202-140001-aaaa" aria-label="&lt;b&gt;Reel&lt;/b&gt; &amp; more. a line, Video, today">&lt;b&gt;Reel&lt;/b&gt; &amp; more</button></h3>');
    expect(card).toContain('<p class="card-body">second</p>');
    expect(card.endsWith('<p class="card-foot"><span>today</span></p></article>')).toBe(true);
  });
  it('a pinned checklist says so, and its dot has the hairline', () => {
    const card = cardHtml(mk({ kind: 'list', pinned: true, text: 'Kit\n- [x] tape\n- [ ] gels' }), NOW);
    expect(card).toContain('aria-label="Kit. a checklist, Video, pinned, 1 of 2 done"');
    expect(card).toContain('class="hair"');
    expect(cardHtml(mk({ kind: 'points', text: 'Looks\n- a\n- b' }), NOW)).toContain('aria-label="Looks. points, Video, 2 points"');
  });
  it('an empty scrap, no shelf, and no foot', () => {
    const card = cardHtml(mk({ text: '', shelf: '', changed: '2026-11-01T10:00:00.000Z' }), NOW);
    expect(card).toContain('data-shelf="Ideas"');
    expect(card).toContain('>Empty note</button>');
    expect(card).toContain('aria-label="Empty note. a line, Ideas"');
    expect(card).not.toContain('card-foot');
    expect(card).not.toContain('card-body');
  });
  it('without a time given it reads the clock', () => {
    expect(cardHtml(mk({ changed: new Date().toISOString() }))).toContain('<p class="card-foot"><span>today</span></p>');
  });
});

describe('the Mac\'s label and search marks', () => {
  it('a running number counted from his first note, moved-on ones included, ties by id', () => {
    const a = mk({ id: '20261202-140003-aaaa', made: '2026-12-03T10:00:00.000Z' });
    const b = mk({ id: '20261202-140002-aaaa', made: '2026-12-01T10:00:00.000Z', movedOn: '2026-12-02T00:00:00.000Z' });
    const c = mk({ id: '20261202-140001-aaaa', made: '2026-12-01T10:00:00.000Z' });
    expect([...numbersOf([a, b, c])]).toEqual([['20261202-140001-aaaa', 1], ['20261202-140002-aaaa', 2], ['20261202-140003-aaaa', 3]]);
    expect(numbersOf([]).size).toBe(0);
    expect(numbersOf(undefined).size).toBe(0);
  });
  it('the label: three digits and the day it was made', () => {
    expect(labelOfCard(mk(), 4)).toBe('No. 004 · 1 Dec');
    expect(labelOfCard(mk({ made: '2026-11-30T23:59:59.000Z' }), 1234)).toBe('No. 1234 · 30 Nov');
    expect(labelOfCard({ made: 'nope' }, 'x')).toBe('No. 000');
    expect(labelOfCard({ made: '2026-12-05T10:00:00.000Z' }, -2.5)).toBe('No. 000 · 5 Dec');
  });
  it('the label sits at the foot\'s right; a card with only the label is marked so the phone can hide it', () => {
    expect(cardHtml(mk(), NOW, { no: 4 })).toContain('<p class="card-foot"><span>today</span><span class="card-no">No. 004 · 1 Dec</span></p>');
    expect(cardHtml(mk({ text: 'Only' }), Date.parse('2026-12-09T10:00:00Z'), { no: 7 })).toContain('<p class="card-foot only-no"><span></span><span class="card-no">No. 007 · 1 Dec</span></p>');
  });
  it('the words he searched for sit in a mark in the title, the items, the points and the body', () => {
    expect(cardHtml(mk({ text: 'Fog test\nmore fog' }), NOW, { query: 'fog' })).toContain('<mark>Fog</mark> test</button>');
    expect(cardHtml(mk({ text: 'Fog test\nmore fog' }), NOW, { query: 'fog' })).toContain('more <mark>fog</mark>');
    expect(cardHtml(mk({ kind: 'list', text: 'L\n- [ ] fog lamp' }), NOW, { query: 'lamp' })).toContain('<span>fog <mark>lamp</mark></span>');
    expect(cardHtml(mk({ kind: 'points', text: 'P\n- neon fog' }), NOW, { query: 'neon' })).toContain('<li><mark>neon</mark> fog</li>');
    expect(cardHtml(mk({ text: 'Fog' }), NOW)).not.toContain('<mark>');
    expect(contentsOf(mk({ text: 'T\nfog' }))).toBe('<p class="card-body">fog</p>');
  });
});

describe('columns', () => {
  it('a phone always has two', () => {
    expect(columnsFor(390, true)).toBe(2);
    expect(columnsFor(1400, true)).toBe(2);
    expect(columnsFor(0, true)).toBe(2);
  });
  it('the Mac: two when narrow, three, then one more per 260px, at most six', () => {
    expect(columnsFor(559)).toBe(2);
    expect(columnsFor(560)).toBe(3);
    expect(columnsFor(1039)).toBe(3);
    expect(columnsFor(1040)).toBe(4);
    expect(columnsFor(1300)).toBe(5);
    expect(columnsFor(5000)).toBe(6);
  });
  // An iPad held sideways: a project's wall between the shelves and the Stages column is about 250px, and two columns
  // of 120px broke "Shoots & looks" into four lines (2026-12-17). The reason sits here, not in card-html.mjs: the page
  // speed budget sits right at its edge, and a longer comment in that file tipped it under (Lighthouse 0.89).
  it('one when the wall is very narrow (a project on an iPad held sideways)', () => {
    expect(columnsFor(254)).toBe(1);
    expect(columnsFor(1)).toBe(1);
    expect(columnsFor(319)).toBe(1);
    expect(columnsFor(320)).toBe(2); // a narrow Mac window keeps its two
    expect(columnsFor(380)).toBe(2);
  });
  it('bad widths, and a box not laid out yet, are narrow', () => {
    expect(columnsFor(0)).toBe(2);
    expect(columnsFor(undefined)).toBe(2);
    expect(columnsFor('wide')).toBe(2);
    expect(columnsFor(-50)).toBe(2);
  });
  it('the next card goes in the shortest column, the leftmost when level', () => {
    expect(shortestColumn([120, 80, 200])).toBe(1);
    expect(shortestColumn([0, 0, 0])).toBe(0);
    expect(shortestColumn([50, 30, 30])).toBe(1);
    expect(shortestColumn([7])).toBe(0);
    expect(shortestColumn([])).toBe(0);
    expect(shortestColumn(undefined)).toBe(0);
  });
});

describe('only a checklist counts done items, only points count points', () => {
  it('a line or a page with boxes or bullets in it says nothing of them', () => {
    expect(footOf(mk({ kind: 'note', text: 'T\n- [ ] a\n- [x] b', changed: 'nope' }))).toBe('');
    expect(footOf(mk({ kind: 'note', text: 'T\n- a\n- b', changed: 'nope' }))).toBe('');
  });
  it('the items on a card follow one another', () => {
    expect(contentsOf(mk({ kind: 'list', text: 'T\n- [ ] a\n- [ ] b' }))).toContain('<span>a</span></li><li class="item">');
  });
});

describe('pin from the card (Starky, 2026-12-09: "dont make the user have to open to unpin or pin")', () => {
  it('a ring pin at the right of the shelf line, saying what a press does', () => {
    const html = cardHtml(mk(), NOW);
    expect(html).toContain(`<button type="button" class="ring-btn card-pin" data-pin="${mk().id}" data-on="false" aria-pressed="false" aria-label="Pin Reel">${icon('pin', 15)}</button></p>`);
    expect(html.indexOf('card-pin')).toBeLessThan(html.indexOf('card-title'));
  });
  it('a pinned card: the pin is on, and a press unpins', () => {
    const html = cardHtml(mk({ pinned: true }), NOW);
    expect(html).toContain('data-on="true" aria-pressed="true" aria-label="Unpin Reel">');
  });
  it('an untitled empty note still names what it pins; the name is escaped', () => {
    expect(cardHtml(mk({ text: '' }), NOW)).toContain('aria-label="Pin Empty note"');
    expect(cardHtml(mk({ text: '<b>x</b>' }), NOW)).toContain('aria-label="Pin &lt;b&gt;x&lt;/b&gt;"');
  });
});

// Starky, 2026-12-27: any line of a regular note can be a bullet, so its card shows them, and never hides the writing.
describe('bullets among plain writing on a card', () => {
  const mixed = 'Call notes\nShe wants fog\n- gels\n- clamps\n- haze';
  it('a note shows its bullet as a dot, a checkbox as written', () => {
    expect(contentsOf(mk({ text: 'Kit\nbring\n- fog\n* gels' }))).toBe('<p class="card-body">bring<br>• fog<br>• gels</p>');
    expect(openingOf('T\n- [ ] tape').lines).toEqual(['- [ ] tape']);
  });
  it('points with writing between them keep every line, in order', () => {
    expect(contentsOf(mk({ kind: 'points', text: mixed }))).toBe('<p class="card-body">She wants fog<br>• gels<br>• clamps<br>• haze</p>');
  });
  it('points alone stay a list, with a title line or his own title', () => {
    expect(contentsOf(mk({ kind: 'points', text: 'Kit\n- fog' }))).toContain('<ul class="card-points">');
    expect(onlyPoints({ text: '- fog\n\n- gels' })).toBe(true);
    expect(onlyPoints({ title: 'Kit', text: '- fog' })).toBe(true);
    expect(onlyPoints({ title: 'Kit', text: 'bring\n- fog' })).toBe(false);
    expect(onlyPoints({ text: mixed })).toBe(false);
    expect(onlyPoints({ text: 'Kit' })).toBe(false);
    expect(onlyPoints({ text: '' })).toBe(false);
    expect(onlyPoints(null)).toBe(false);
  });
  it('the foot counts what is left only for a list of points', () => {
    const many = Array.from({ length: 8 }, (_, i) => `- p${i}`).join('\n');
    expect(footOf(mk({ kind: 'points', text: many }))).toBe('8 points, and 2 more');
    expect(footOf(mk({ kind: 'points', text: `T\nbring\n${many}` }))).toBe('8 points');
  });
});
