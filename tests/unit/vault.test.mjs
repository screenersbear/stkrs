// The notes folder opens as a plain markdown vault (Obsidian or any notes app) with nothing to convert: one .md per
// note, standard YAML front matter, checkboxes as "- [ ]", file names he can read. Made-up notes only.
import { describe, expect, it } from 'vitest';
import { load } from 'js-yaml';
import { MOST, fileNameFor, pathFor, pathInUrl, renamesFor, wordsForName } from '../../ui/logic/file-names.mjs';
import { KINDS, idOfPath, readScrap, tidy, unquoted, writeScrap, yamlValue } from '../../ui/logic/scrap-format.mjs';
import { wordsForKind } from '../../ui/logic/change-kind.mjs';

const ID = '20261205-100002-abcd';
const frontOf = (text) => load(/^---\n([\s\S]*?)\n---\n/.exec(text)[1]);

describe('file names he can read', () => {
  it('the first words, then the id', () => {
    expect(fileNameFor({ id: ID, text: 'Summoning sickness\n- an app' })).toBe(`Summoning sickness ${ID}.md`);
    expect(fileNameFor({ id: ID, title: 'Invoice for Kettle', text: '1850, net 30' })).toBe(`Invoice for Kettle ${ID}.md`); // his title first (2026-12-24)
    expect(pathFor({ id: ID, text: '# Manifesto\nwords' })).toBe(`stkrs/scraps/Manifesto ${ID}.md`);
    expect(fileNameFor({ id: ID, text: '- [ ] milk\n- [ ] eggs' })).toBe(`milk ${ID}.md`);
  });
  it('accents come off; marks a file name cannot hold go', () => {
    expect(wordsForName('Café: notes/ideas? *now* #1 [x] <b> "q" | 😀')).toBe('Cafe notes ideas now 1 x b q');
    expect(wordsForName("Nadia's call (3) & rates + 10.5")).toBe("Nadia's call (3) & rates + 10.5");
    expect(wordsForName('...hidden.')).toBe('hidden');
    expect(wordsForName('- dash first')).toBe('dash first');
  });
  it('long first lines are cut at a space, never past 50 letters', () => {
    const long = wordsForName('Photographs should feel like moments from stories already unfolding in rooms');
    expect(long).toBe('Photographs should feel like moments from stories');
    expect(long.length).toBeLessThanOrEqual(MOST);
    expect(wordsForName('x'.repeat(80))).toBe('x'.repeat(50));
    expect(wordsForName('ab, '.repeat(30)).endsWith(',')).toBe(false);
  });
  it('no words, or only marks: just the id', () => {
    expect(fileNameFor({ id: ID, text: '' })).toBe(`${ID}.md`);
    expect(fileNameFor({ id: ID, text: '😀 ★' })).toBe(`${ID}.md`);
    expect(fileNameFor(undefined)).toBe('undefined.md');
    expect(wordsForName(undefined)).toBe('');
  });
  it('the id is found again from either kind of name, and nothing else is a note', () => {
    expect(idOfPath(`stkrs/scraps/${ID}.md`)).toBe(ID);
    expect(idOfPath(`stkrs/scraps/Summoning sickness ${ID}.md`)).toBe(ID);
    expect(idOfPath(pathFor({ id: ID, text: "Nadia's (3) & more" }))).toBe(ID);
    expect(idOfPath('stkrs/scraps/Summoning sickness.md')).toBe(null);
    expect(idOfPath(`stkrs/scraps/sub/x ${ID}.md`)).toBe(null);
    expect(idOfPath(`stkrs/scraps/x ${ID}.md.tmp`)).toBe(null);
    expect(idOfPath(`stkrs/scraps/x${ID}.md`)).toBe(null);
  });
  it('a path in a GitHub address: each part encoded, the slashes kept', () => {
    expect(pathInUrl(`stkrs/scraps/Nadia's (3) & more + 1 ${ID}.md`)).toBe(`stkrs/scraps/Nadia's%20(3)%20%26%20more%20%2B%201%20${ID}.md`);
    expect(pathInUrl(`stkrs/scraps/${ID}.md`)).toBe(`stkrs/scraps/${ID}.md`);
    expect(pathInUrl(undefined)).toBe('');
  });
});

describe('standard YAML front matter', () => {
  it('plain values stay plain, so Mother and older files read the same', () => {
    expect(yamlValue('Shoots & looks')).toBe('Shoots & looks');
    expect(yamlValue('video, newsletter')).toBe('video, newsletter');
    expect(yamlValue('Dec reel part 2')).toBe('Dec reel part 2');
    expect(yamlValue('see#12')).toBe('see#12');
    expect(yamlValue('10:30am')).toBe('10:30am');
    expect(yamlValue('')).toBe('');
    expect(yamlValue(undefined)).toBe('');
  });
  it('a value YAML would misread is quoted', () => {
    for (const v of ['Dec reel: part 2', 'see #12', '& more', '"quoted"', '- list', 'a: b', '@home', '[1] ref', '%20', 'yes', 'No', 'null', '~', ' lead', 'trail ', 'ends:', "it's", "'q'", '{x}', '!x', '*x', '|x', '>x', '?x', ',x', '`x'].filter((v) => v !== "it's")) {
      expect(yamlValue(v)).toBe(JSON.stringify(v));
    }
    expect(yamlValue("it's")).toBe("it's");
  });
  it('quotes come off again when read; a plain value is untouched', () => {
    expect(unquoted('"Dec reel: part 2"')).toBe('Dec reel: part 2');
    expect(unquoted('"say \\"hi\\""')).toBe('say "hi"');
    expect(unquoted("'it''s'")).toBe("it's");
    expect(unquoted(' plain ')).toBe('plain');
    expect(unquoted('"')).toBe('"');
    expect(unquoted('"broken \\x"')).toBe('"broken \\x"');
    expect(unquoted(undefined)).toBe('');
  });
  it('every kind, with awkward words in every field, is valid YAML that reads back the same', () => {
    for (const kind of KINDS) {
      const raw = { id: ID, made: '2026-12-05T10:00:02.000Z', changed: '2026-12-05T11:00:00.000Z', kind, shelf: 'Zines: & more', sortedBy: 'you',
        pinned: true, became: ['video', 'client job'], becameNote: 'see #12: "the cut"', from: 'phone', place: 12.5, sticker: '- x', color: 'yes', edge: '@e',
        text: wordsForKind('Title\n- one\n- two', kind) };
      const text = writeScrap(raw);
      const front = frontOf(text);
      expect(front).toMatchObject({ id: ID, kind, shelf: 'Zines: & more', sorted_by: 'you', pinned: true, became: 'video, client job',
        became_note: 'see #12: "the cut"', from: 'phone', place: 12.5, sticker: '- x', color: 'yes', edge: '@e' });
      expect(readScrap(text)).toEqual(tidy(raw));
    }
  });
  it('checkboxes are "- [ ]" and "- [x]", points are "- ", in the body as written', () => {
    const list = writeScrap({ id: ID, kind: 'list', text: 'Kit\n- [ ] tape\n- [x] gels' });
    expect(list.endsWith('---\nKit\n- [ ] tape\n- [x] gels\n')).toBe(true);
    expect(writeScrap({ id: ID, kind: 'points', text: 'Looks\n- fog\n- neon' }).endsWith('---\nLooks\n- fog\n- neon\n')).toBe(true);
  });
  it('an older file, written before quoting, still reads', () => {
    const old = `---\nid: ${ID}\nmade: 2026-12-02T14:08:12.000Z\nkind: note\nshelf: Shoots & looks\nbecame: video, newsletter\nbecame_note: Dec reel\nfrom: mac\n---\nOld words`;
    expect(readScrap(old)).toMatchObject({ shelf: 'Shoots & looks', became: ['video', 'newsletter'], becameNote: 'Dec reel', text: 'Old words', place: null });
  });
});

describe('a long page', () => {
  const page = Array.from({ length: 220 }, (_, i) => (i % 20 === 0 ? `## Part ${i / 20 + 1}\n` : '') + `Line ${i} with **bold**, *italic*, and words: ten more words to make this line long enough.`).join('\n');
  it('2,000 words and more go through the file and back exactly', () => {
    expect(page.split(/\s+/).length).toBeGreaterThan(2000);
    const back = readScrap(writeScrap({ id: ID, kind: 'page', text: `# Manifesto\n${page}\n\n- [ ] send it` }));
    expect(back.text).toBe(`# Manifesto\n${page}\n\n- [ ] send it`);
    expect(frontOf(writeScrap(back)).kind).toBe('page');
  });
});

describe('renaming the older files once', () => {
  const s = (id, text) => ({ id, text });
  it('only files named by their id alone, and only when there are words to name them by', () => {
    const files = [
      { name: `${ID}.md`, scrap: s(ID, 'Kit list\n- [ ] tape') },
      { name: 'Already named 20261205-100003-abcd.md', scrap: s('20261205-100003-abcd', 'Already named') },
      { name: '20261205-100004-abcd.md', scrap: s('20261205-100004-abcd', '') },
      { name: 'odd.md', scrap: s('20261205-100005-abcd', 'Odd') },
    ];
    expect(renamesFor(files)).toEqual([{ from: `${ID}.md`, to: `Kit list ${ID}.md` }]);
  });
  it('a name already taken is left alone; nothing, or bad rows, is nothing to do', () => {
    expect(renamesFor([{ name: `${ID}.md`, scrap: s(ID, 'Kit') }, { name: `Kit ${ID}.md`, scrap: s(ID, 'Kit') }])).toEqual([]);
    expect(renamesFor([])).toEqual([]);
    expect(renamesFor(undefined)).toEqual([]);
    expect(renamesFor([{ name: 'x.md' }, { name: 'y.md', scrap: {} }])).toEqual([]);
  });
});
