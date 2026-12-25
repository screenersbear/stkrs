// A STICKER'S OWN TITLE (Starky, 2026-12-07: "add the ability to add titles to stickers... and then an ability to
// edit it later"), and the shelf's name at the top of an open note that opens Move ("an ability to change the shelf a
// sticker is on if it got mislabeled"). Made-up notes only.
import { describe, it, expect } from 'vitest';
import { MOST_TITLE, tidyTitle, withTitle, splitTitle } from '../../ui/logic/titles.mjs';
import { readScrap, writeScrap, tidy } from '../../ui/logic/scrap-format.mjs';
import { shownTitle } from '../../ui/logic/words.mjs';
import { cardHtml, openingOf } from '../../ui/logic/card-html.mjs';
import { typeSizeOf } from '../../ui/logic/note-type.mjs';
import { headHtml, scrapHtml, titleBoxHtml, wordsHtml } from '../../ui/logic/scrap-html.mjs';
import { matches } from '../../ui/logic/search.mjs';
import { routesHtml } from '../../ui/logic/routes-html.mjs';

const ID = '20261207-163000-abcd';
const NOW = '2026-12-07T16:40:00.000Z';
const note = (over = {}) => tidy({ id: ID, text: 'Bring the long lens\nand the grey card', shelf: 'Shoots & looks', ...over });

describe('tidyTitle', () => {
  it('one line, spaces tidied', () => {
    expect(tidyTitle('  Pier\nat   dusk ')).toBe('Pier at dusk');
  });
  it('at most MOST_TITLE letters, and a header marker cannot end the header', () => {
    expect(tidyTitle('x'.repeat(500))).toHaveLength(MOST_TITLE);
    expect(tidyTitle('--- sneaky')).toBe('sneaky');
  });
  it('empty for nothing', () => {
    expect(tidyTitle(undefined)).toBe('');
    expect(tidyTitle(null)).toBe('');
    expect(tidyTitle('   ')).toBe('');
  });
});

describe('withTitle', () => {
  it('sets, changes and takes off a title, marking the note changed', () => {
    const one = withTitle(note(), 'Pier at dusk', NOW);
    expect(one).toMatchObject({ title: 'Pier at dusk', changed: NOW });
    expect(withTitle(one, 'Pier at night', NOW).title).toBe('Pier at night');
    expect(withTitle(one, '  ', NOW).title).toBe('');
  });
  it('leaves the note as it is when nothing changes', () => {
    const s = note({ title: 'Same' });
    expect(withTitle(s, ' Same ', NOW)).toBe(s);
    const bare = { id: ID, text: 'x' };
    expect(withTitle(bare, '', NOW)).toBe(bare);
  });
  it('gives back nothing for nothing', () => {
    expect(withTitle(null, 'x', NOW)).toBe(null);
    expect(withTitle(undefined, 'x', NOW)).toBe(undefined);
  });
});

describe('a title in the note file', () => {
  it('is written as title: under kind and read back the same', () => {
    const text = writeScrap(note({ title: 'Pier: at dusk' }));
    expect(text).toContain('kind: note\ntitle: "Pier: at dusk"\nshelf:');
    expect(readScrap(text).title).toBe('Pier: at dusk');
  });
  it('an untitled note has an empty title line, and older files read back with none', () => {
    expect(writeScrap(note())).toContain('\ntitle:\n');
    expect(readScrap('---\nid: 20261207-163000-abcd\nkind: note\n---\nWords').title).toBe('');
  });
});

describe('the title shown', () => {
  it('his own title before the first line', () => {
    expect(shownTitle(note({ title: 'Pier at dusk' }))).toBe('Pier at dusk');
    expect(shownTitle(note())).toBe('Bring the long lens');
  });
  it('a checklist with a title is called by it, not "Checklist"', () => {
    expect(shownTitle(note({ kind: 'list', text: '- [ ] tape', title: 'Kit' }))).toBe('Kit');
    expect(shownTitle(note({ kind: 'list', text: '- [ ] tape' }))).toBe('Checklist');
  });
  it('the card shows the title, and every line of the words under it', () => {
    const html = cardHtml(note({ title: 'Pier at dusk' }), Date.parse(NOW));
    expect(html).toContain('>Pier at dusk</button></h3>');
    expect(html).toContain('<p class="card-body">Bring the long lens<br>and the grey card</p>');
    expect(cardHtml(note(), Date.parse(NOW))).toContain('<p class="card-body">and the grey card</p>');
  });
  it('openingOf keeps the first line only when the note is titled', () => {
    expect(openingOf('One\nTwo', { titled: true }).lines).toEqual(['One', 'Two']);
    expect(openingOf('One\nTwo').lines).toEqual(['Two']);
    expect(openingOf('', { titled: true }).lines).toEqual([]);
  });
  it('a short note with a title is set as a normal title, not a poster', () => {
    expect(typeSizeOf(note({ text: 'Fog' }))).toBe('xl');
    expect(typeSizeOf(note({ text: 'Fog', title: 'Weather' }))).toBe('');
  });
  it('search and Routes use the title too', () => {
    expect(matches(note({ title: 'Lighthouse' }), 'lighthouse')).toBe(true);
    expect(matches(note(), 'lighthouse')).toBe(false);
    expect(routesHtml([note({ title: 'Lighthouse', movedOn: NOW })])).toContain('<span class="t">Lighthouse</span>');
  });
});

describe('a title too long for one', () => {
  const long = `${'word '.repeat(30)}end`; // 153 letters
  it('ends at a space, and nothing is lost', () => {
    const { title, over } = splitTitle(long);
    expect(title.length).toBeLessThanOrEqual(MOST_TITLE);
    expect(title.endsWith('word')).toBe(true);
    expect(`${title} ${over}`).toBe(long);
    expect(splitTitle('a'.repeat(120))).toEqual({ title: 'a'.repeat(120), over: '' });
    expect(splitTitle('a'.repeat(125))).toEqual({ title: 'a'.repeat(120), over: 'aaaaa' });
    expect(splitTitle(`${'a'.repeat(120)} b`)).toEqual({ title: 'a'.repeat(120), over: 'b' });
  });
  it('is tidied like any title', () => {
    expect(splitTitle('--- Pier\n at  dusk ')).toEqual({ title: 'Pier at dusk', over: '' });
    expect(splitTitle(null)).toEqual({ title: '', over: '' });
  });
  it('goes on at the top of the note: a line, or a thing to do on a checklist', () => {
    const { over } = splitTitle(long);
    expect(withTitle(note({ text: 'the words' }), long, NOW).text).toBe(`${over}\nthe words`);
    expect(withTitle(note({ text: '' }), long, NOW).text).toBe(over);
    expect(withTitle(note({ kind: 'list', text: '- [ ] milk' }), long, NOW).text).toBe(`- [ ] ${over}\n- [ ] milk`);
    const same = note({ title: splitTitle(long).title, text: 'the words' });
    expect(withTitle(same, long, NOW)).toMatchObject({ title: same.title, text: `${over}\nthe words`, changed: NOW });
  });
});

describe('the title box in the open note', () => {
  it('holds the title, with Add a title when there is none', () => {
    expect(titleBoxHtml(note({ title: 'Tom & Ana' }))).toContain('>Tom &amp; Ana</textarea>');
    expect(titleBoxHtml(note())).toContain('placeholder="Add a title"');
    expect(titleBoxHtml(note())).not.toContain('maxlength'); // it cut a pasted paragraph (2026-12-24); splitTitle keeps the rest
    expect(titleBoxHtml({})).toContain('></textarea>');
  });
  it('sits over the words of every kind while writing', () => {
    for (const kind of ['note', 'points', 'page', 'list']) expect(wordsHtml(note({ kind }))).toContain('id="title-words"');
  });
  it('a titled checklist drops its own heading; a page always shows its title box over its words, never a read mode', () => {
    expect(wordsHtml(note({ kind: 'list', text: '- [ ] tape', title: 'Kit' }))).not.toContain('scrap-title');
    expect(wordsHtml(note({ kind: 'list', text: '- [ ] tape' }))).toContain('<h2 class="scrap-title">Checklist</h2>');
    const page = wordsHtml(note({ kind: 'page', title: 'Plan', text: 'First line\nSecond' }), { reading: true });
    expect(page).toContain('id="title-words"');
    expect(page).not.toContain('scrap-title');
    expect(page).toContain('<div class="ln" data-kind="p" data-mark="">First line</div>');
  });
});

describe('the shelf at the top of an open note', () => {
  it('is a button that opens Move, with its dot and name', () => {
    const html = headHtml(note());
    expect(html).toContain('class="sh shelf-btn" data-act="move" aria-expanded="false" aria-label="Shelf: Shoots &amp; looks. Change the shelf"');
    expect(html).toContain('<span>Shoots &amp; looks</span>');
    expect(headHtml(note(), { open: true })).toContain('aria-expanded="true"');
  });
  it('a note with no shelf reads Ideas', () => {
    expect(headHtml(note({ shelf: '' }))).toContain('<span>Ideas</span>');
  });
  it('the shelves show at the top of the note, before its dot, only while open', () => {
    const open = scrapHtml(note(), { open: 'move' });
    expect(open.indexOf('move-panel')).toBeGreaterThan(-1);
    expect(open.indexOf('move-panel')).toBeLessThan(open.indexOf('scrap-top'));
    expect(scrapHtml(note(), {})).not.toContain('move-panel');
  });
});

describe('a title counts for the shelf (2026-12-24)', () => {
  it('giving one sorts the note again, unless he or Mother placed it', () => {
    const note = tidy({ id: '20261207-100000-aaaa', made: '2026-12-07T10:00:00.000Z', text: '1850, net', shelf: 'Ideas' });
    expect(withTitle(note, 'Invoice for Kettle', '2026-12-08T10:00:00.000Z')).toMatchObject({ shelf: 'Clients & calls', sortedBy: 'app' });
    expect(withTitle({ ...note, sortedBy: 'you' }, 'Invoice for Kettle', '2026-12-08T10:00:00.000Z').shelf).toBe('Ideas');
  });
});
