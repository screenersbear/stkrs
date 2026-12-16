// Archive asks for a note to file it with (Starky, 2026-12-07: "a popup that asks if you want to leave a note with
// filing it ... if it gets unarchived, this still stays attached"), and the popup in the middle of the screen that asks
// it (and Grow's question). Logic only: ui/components/ask.js shows it.
import { describe, expect, it } from 'vitest';
import { archive, unarchive } from '../../ui/logic/became.mjs';
import { readScrap, tidy, writeScrap } from '../../ui/logic/scrap-format.mjs';
import { filedHtml, scrapHtml, actionsHtml } from '../../ui/logic/scrap-html.mjs';
import { askHtml } from '../../ui/logic/ask-html.mjs';
import { findIn } from '../../ui/logic/search.mjs';

const T = '2026-12-07T04:00:00.000Z';
const base = tidy({ id: '20261207-040000-abcd', made: T, shelf: 'Ideas', text: 'A made-up idea' });

describe('the filing note', () => {
  it('archive keeps the note he leaves, and Restore keeps it on', () => {
    const a = archive(base, T, 'Shot it in May, the reel is up');
    expect(a).toMatchObject({ archived: T, filedNote: 'Shot it in May, the reel is up' });
    const back = unarchive(a, T);
    expect(back.archived).toBe('');
    expect(back.filedNote).toBe('Shot it in May, the reel is up');
  });
  it('archiving again without a new note keeps the old one; an empty one clears it', () => {
    const a = archive({ ...base, filedNote: 'first time' }, T);
    expect(a.filedNote).toBe('first time');
    expect(archive({ ...base, filedNote: 'first time' }, T, '').filedNote).toBe('');
    expect(archive(base, T).filedNote).toBe('');
  });
  it('the note is one tidy line, at most 500 letters', () => {
    expect(archive(base, T, '  two\nlines  ').filedNote).toBe('two lines');
    expect(archive(base, T, 'x'.repeat(900)).filedNote).toHaveLength(500);
    expect(archive(base, T, null).filedNote).toBe('');
    expect(archive(base, T, 42).filedNote).toBe('42');
  });
  it('is kept in the file as filed_note, and read back', () => {
    const file = writeScrap({ ...base, archived: T, filedNote: 'Why: the client went quiet' });
    expect(file).toContain('filed_note:');
    expect(readScrap(file).filedNote).toBe('Why: the client went quiet');
    expect(readScrap(writeScrap(base)).filedNote).toBe('');
    expect(tidy({ ...base, filedNote: 'a\nb' }).filedNote).toBe('a b');
  });
  it('search finds a note by its filing note', () => {
    const list = [{ ...base, filedNote: 'the reel is up' }, tidy({ ...base, id: '20261207-040001-abcd', text: 'Other' })];
    expect(findIn(list, 'reel').map((s) => s.id)).toEqual([base.id]);
    const older = { id: 'x', text: 'An older note', shelf: 'Ideas', became: [], becameNote: '' }; // read before filed_note
    expect(findIn([older], 'older')).toHaveLength(1);
    expect(findIn([older], 'reel')).toHaveLength(0);
  });
  it('the open note shows it, with or without the archive, and escapes it', () => {
    expect(filedHtml(base)).toBe('');
    expect(filedHtml({ ...base, filedNote: 'Done <b>well</b>' })).toContain('Done &lt;b&gt;well&lt;/b&gt;');
    expect(filedHtml({ ...base, filedNote: 'kept' })).toContain('Where it went');
    // An old note's "Where is it now?" answer shows too, once when both say the same.
    expect(filedHtml({ ...base, becameNote: 'reel, Dec' })).toContain('<p>reel, Dec</p>');
    expect(filedHtml({ ...base, filedNote: 'site', becameNote: 'reel' })).toContain('<p>site</p><p>reel</p>');
    expect(filedHtml({ ...base, filedNote: 'same', becameNote: 'same' }).match(/<p>/g)).toHaveLength(1);
    expect(scrapHtml({ ...base, filedNote: 'kept after restore' })).toContain('kept after restore');
  });
});

describe('Grow and Bin ask without a line at the bottom', () => {
  it('Grow is never armed in place any more; Bin turns to Sure? on the first press', () => {
    expect(actionsHtml(base, { growing: true, open: 'more' })).toContain('data-act="grow" aria-label="Page"');
    expect(actionsHtml(base, { armed: true, open: 'more' })).toContain('data-act="bin" aria-label="Sure?" data-armed="true"');
  });
});

describe('askHtml: the popup in the middle', () => {
  it('a question with its words and two buttons, the yes one named', () => {
    const html = askHtml({ title: 'Grow this note?', words: 'A page beside it.', yes: 'Grow it', no: 'Not now' });
    expect(html).toContain('role="alertdialog"');
    expect(html).toContain('<h2 class="ask-title" id="ask-title">Grow this note?</h2>');
    expect(html).toContain('A page beside it.');
    expect(html).toContain('data-ask="yes">Grow it</button>');
    expect(html).toContain('data-ask="no">Not now</button>');
    expect(html).not.toContain('<textarea');
  });
  it('with a box for his words: labelled, filled with what he wrote before', () => {
    const html = askHtml({ title: 'Archive this note?', yes: 'Archive', no: 'Not now', field: { label: 'A note to file it with', value: 'old <words>', placeholder: 'What it did' } });
    expect(html).toContain('<label class="visually-hidden" for="ask-text">A note to file it with</label>');
    expect(html).toContain('placeholder="What it did"');
    expect(html).toContain('>old &lt;words&gt;</textarea>');
    expect(html).toContain('maxlength="500"');
  });
  it('escapes everything and falls back to plain words', () => {
    const html = askHtml({ title: '<x>', words: '<y>' });
    expect(html).toContain('&lt;x&gt;');
    expect(html).toContain('&lt;y&gt;');
    expect(html).toContain('data-ask="yes">Yes</button>');
    expect(html).toContain('data-ask="no">Not now</button>');
    expect(askHtml()).toContain('role="alertdialog"');
    expect(askHtml({ field: {} })).toContain('></textarea>');
  });
});
