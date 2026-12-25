import { afterEach, describe, expect, it } from 'vitest';
import { ALL_SHELVES, DEFAULT_SHELF, byNewest, learnFrom, moveTo, placedBy, shelfFor, shelvesOf, sorted } from '../../ui/logic/sort.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const mk = (n, extra = {}) => tidy({ id: `20261202-1400${String(n).padStart(2, '0')}-aaaa`, made: `2026-12-02T14:00:${String(n).padStart(2, '0')}.000Z`, ...extra });

// A Keep-style batch, written the way he writes, and where he would put each one (self-check 2).
const BATCH = [
  ['Call w/ Rose about the agency rates for March', 'Clients & calls'],
  ['send invoice to Lumen + chase the deposit', 'Clients & calls'],
  ['quote for the hotel campaign, usage 2 yrs', 'Clients & calls'],
  ['lighting test: one gel, hard flash, model against the blue door', 'Shoots & looks'],
  ['moodboard for the chef portraits', 'Shoots & looks'],
  ['casting call - two actors, mid 30s', 'Shoots & looks'],
  ['reel from the BTS footage, 30s', 'Video'],
  ['youtube: how I direct with situations not poses (script)', 'Video'],
  ['newsletter #4 - documenting fictions', 'Writing'],
  ['caption ideas for the bus stop post', 'Writing'],
  ['Mother should read my keep notes', 'Apps'],
  ['bug: hub button does nothing on the second screen', 'Apps'],
  ['- milk\n- eggs\n- tape', 'Lists & errands'],
  ['renew studio insurance', 'Lists & errands'],
  ['pick up dry cleaning, pharmacy', 'Lists & errands'],
  ['what if every portrait had a second, smaller person in it', 'Shoots & looks'],
  ['a film still from a movie that doesn\'t exist', 'Video'],
  ['the idea of the lounge', 'Ideas'],
];

describe('shelfFor', () => {
  it.each(BATCH)('%s -> %s', (text, shelf) => {
    expect(shelfFor(text, text.startsWith('- ') ? 'list' : 'note').shelf).toBe(shelf);
  });
  it('sorts the whole batch the way he would', () => {
    const right = BATCH.filter(([text, shelf]) => shelfFor(text, text.startsWith('- ') ? 'list' : 'note').shelf === shelf).length;
    expect(right / BATCH.length).toBe(1);
  });
  it('says why', () => {
    expect(shelfFor('shoot with the model').why).toBe('It says "shoot", "model".');
    expect(shelfFor('hello').why).toMatch(/ideas/);
    expect(shelfFor('x\ny', 'list')).toEqual({ shelf: 'Lists & errands', why: 'It is a checklist.' });
    expect(shelfFor('x\n- y\n- z', 'points').shelf).toBe(DEFAULT_SHELF); // points are loose ideas, not to-dos
    expect(shelfFor(null).shelf).toBe(DEFAULT_SHELF);
  });
  it('words in the first line count double', () => {
    expect(shelfFor('video idea\nfor the shoot').shelf).toBe('Video');
    expect(shelfFor('shoot idea\nfor the video').shelf).toBe('Shoots & looks');
  });
  it('matches whole words only', () => {
    expect(shelfFor('settle the bill').shelf).toBe('Lists & errands');
    expect(shelfFor('outset').shelf).toBe(DEFAULT_SHELF);
    expect(shelfFor('pickup truck').shelf).toBe(DEFAULT_SHELF);
  });
});

describe('sorted, placedBy, moveTo', () => {
  it('the rules shelve a scrap', () => {
    expect(sorted(mk(1, { text: 'reel cut' }))).toMatchObject({ shelf: 'Video', sortedBy: 'app' });
  });
  it('never moves one Mother or he placed', () => {
    const m = mk(1, { text: 'reel', shelf: 'Mother picks', sortedBy: 'mother' });
    expect(sorted(m)).toBe(m);
    expect(sorted(mk(1, { text: 'reel', sortedBy: 'you' })).shelf).toBe(DEFAULT_SHELF);
    expect(sorted(mk(1, { text: 'reel', sortedBy: 'mother', shelf: '' })).shelf).toBe(DEFAULT_SHELF);
  });
  it('says who placed it', () => {
    expect(placedBy(mk(1, { sortedBy: 'mother' }))).toBe('Mother put it here.');
    expect(placedBy(mk(1, { sortedBy: 'you' }))).toBe('You put it here.');
    expect(placedBy(mk(1, { text: 'reel' }))).toBe('It says "reel".');
  });
  it('moves by hand, or back to the rules', () => {
    expect(moveTo(mk(1), '  Big   ideas ')).toMatchObject({ shelf: 'Big ideas', sortedBy: 'you' });
    expect(moveTo(mk(1, { text: 'reel', shelf: 'X', sortedBy: 'you' }), '')).toMatchObject({ shelf: 'Video', sortedBy: 'app' });
    expect(moveTo(mk(1, { text: 'reel' }), null).sortedBy).toBe('app');
  });
});

describe('shelvesOf', () => {
  it('groups live scraps: pinned first, known order, his own shelves, ideas last', () => {
    const list = [mk(1, { text: 'a', shelf: 'Ideas' }), mk(2, { text: 'reel', shelf: 'Video' }), mk(3, { text: 'p', shelf: 'Video', pinned: true }),
      mk(4, { text: 'gone', shelf: 'Video', movedOn: '2026-12-03T00:00:00.000Z' }), mk(5, { text: 'own', shelf: 'Zines', sortedBy: 'you' }), mk(6, { text: 'blank', shelf: '' }),
      mk(7, { text: 'shoot', shelf: 'Shoots & looks' })];
    const got = shelvesOf(list);
    expect(got.map((g) => g.shelf)).toEqual(['Pinned', 'Shoots & looks', 'Video', 'Zines', 'Ideas']);
    expect(got.at(-1).scraps.map((s) => s.text)).toEqual(['blank', 'a']);
  });
  it('leaves archived scraps out', () => {
    const got = shelvesOf([mk(1, { text: 'here', shelf: 'Video' }), mk(2, { text: 'put away', shelf: 'Video', archived: '2026-12-06T12:00:00.000Z' })]);
    expect(got.flatMap((g) => g.scraps).map((s) => s.text)).toEqual(['here']);
  });
  it('is empty with nothing', () => {
    expect(shelvesOf([])).toEqual([]);
    expect(shelvesOf(undefined)).toEqual([]);
  });
  it('orders newest first with pinned on top', () => {
    const a = mk(1); const b = mk(2); const c = mk(3, { pinned: true });
    expect([a, b, c].sort(byNewest).map((s) => s.made)).toEqual([c.made, b.made, a.made]);
    expect(byNewest(a, a)).toBe(0);
    expect(byNewest(b, a)).toBe(-1);
    expect(byNewest(a, b)).toBe(1);
    expect(byNewest(c, a)).toBe(-1);
  });
  it('lists every shelf with Ideas last', () => {
    expect(ALL_SHELVES.at(-1)).toBe('Ideas');
    expect(ALL_SHELVES).toHaveLength(7);
  });
});

describe('his title counts (2026-12-24: "Invoice for Kettle" with "1850, net 30" under it waited with the ideas)', () => {
  it('the title is read as the first line', () => {
    expect(sorted(mk(1, { title: 'Invoice for Kettle', text: '1850' }))).toMatchObject({ shelf: 'Clients & calls', sortedBy: 'app' });
    expect(placedBy(mk(1, { title: 'Invoice for Kettle', text: '1850' }))).toBe('It says "invoice".');
    expect(sorted(mk(1, { title: 'Video idea', text: 'for the shoot' })).shelf).toBe('Video');
  });
  it('a project is on no shelf', () => {
    const project = mk(1, { kind: 'project', title: 'Video', text: '' });
    expect(sorted(project)).toBe(project);
  });
  it('a page made from another page stays on its shelf, unless he hands it back to the rules', () => {
    const page = mk(1, { kind: 'page', text: 'the reel', shelf: 'Writing', cameFrom: '20261201-140000-bbbb' });
    expect(sorted(page)).toBe(page);
    expect(placedBy(page)).toBe('It stays with the page it came from.');
    expect(placedBy({ ...page, shelf: 'Video' })).toBe('It says "reel".');
    expect(moveTo(page, '').shelf).toBe('Video');
  });
});

describe('level, plain and Spanish words', () => {
  it('level on count: the shelf with the plainer word wins, not the first in the list', () => {
    expect(shelfFor('light set, the reel').shelf).toBe('Video');
    expect(shelfFor('book flights').shelf).toBe('Lists & errands');
  });
  it('accents and Spanish', () => {
    expect(shelfFor('Reunión con Ana').shelf).toBe('Clients & calls');
    expect(shelfFor('leche, pan').shelf).toBe('Lists & errands');
    expect(shelfFor('retrato de mi abuela').shelf).toBe('Shoots & looks');
  });
});

describe('it learns from the ones he moves himself', () => {
  const his = (n, text, shelf) => mk(n, { text, shelf, sortedBy: 'you' });
  afterEach(() => learnFrom([]));
  it('a word in two notes he put on one shelf counts for it', () => {
    expect(shelfFor('Marisol again').shelf).toBe(DEFAULT_SHELF);
    expect(learnFrom([his(1, 'Marisol on the roof', 'Shoots & looks'), his(2, 'ask Marisol', 'Shoots & looks')])).toBe(1);
    expect(shelfFor('Marisol again')).toEqual({ shelf: 'Shoots & looks', why: 'It says "marisol".' });
  });
  it('a shelf of his own is learned too', () => {
    learnFrom([his(1, 'zine of hands', 'Zines'), his(2, 'zine two', 'Zines')]);
    expect(shelfFor('another zine').shelf).toBe('Zines');
  });
  it('not from one note, two shelves, everyday words, a project, no shelf, or what the rules or Mother placed', () => {
    expect(learnFrom([his(1, 'Marisol', 'Video')])).toBe(0);
    expect(learnFrom([his(1, 'Marisol', 'Video'), his(2, 'Marisol', 'Video'), his(3, 'Marisol', 'Writing')])).toBe(0);
    expect(learnFrom([his(1, 'about this one', 'Video'), his(2, 'about this too', 'Video')])).toBe(0);
    expect(learnFrom([1, 2].map((n) => ({ ...his(n, 'Marisol', 'Video'), kind: 'project' })))).toBe(0);
    expect(learnFrom([1, 2].map((n) => ({ ...his(n, 'Marisol', ''), title: undefined })))).toBe(0);
    expect(learnFrom([mk(1, { text: 'Marisol', shelf: 'Video' }), mk(2, { text: 'Marisol', shelf: 'Video', sortedBy: 'mother' })])).toBe(0);
    expect(learnFrom([{ ...his(1, '', 'Video'), title: undefined }])).toBe(0);
    expect(learnFrom(undefined)).toBe(0);
  });
});
