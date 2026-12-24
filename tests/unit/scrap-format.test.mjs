import { describe, expect, it } from 'vitest';
import { idOfPath, isId, onWall, pathOf, readScrap, tidy, writeScrap } from '../../ui/logic/scrap-format.mjs';

const ID = '20261202-140812-x7k2';
const base = { id: ID, made: '2026-12-02T14:08:12.000Z', changed: '2026-12-02T14:09:30.000Z', kind: 'list', shelf: 'Shoots & looks',
  sortedBy: 'mother', pinned: true, movedOn: '2026-12-03T10:00:00.000Z', became: ['video', 'newsletter'], becameNote: 'Dec reel', from: 'phone', text: '- [ ] tape\n- [x] gels' };

describe('ids and paths', () => {
  it('knows a good id', () => {
    expect(isId(ID)).toBe(true);
    expect(isId('2026-12-02')).toBe(false);
    expect(isId(null)).toBe(false);
    expect(isId('20261202-140812-X7K2')).toBe(false);
  });
  it('maps ids to files and back', () => {
    expect(pathOf(ID)).toBe(`stkrs/scraps/${ID}.md`);
    expect(idOfPath(`stkrs/scraps/${ID}.md`)).toBe(ID);
    expect(idOfPath('stkrs/scraps/notes.md')).toBe(null);
    expect(idOfPath('README.md')).toBe(null);
    expect(idOfPath(undefined)).toBe(null);
    expect(idOfPath(`stkrs/scraps/sub/${ID}.md`)).toBe(null);
    expect(idOfPath(`scraps/${ID}.md`)).toBe(null); // the folder before the one sync repo
  });
});

describe('tidy', () => {
  it('fills every field', () => {
    const s = tidy({ id: ID });
    expect(s).toEqual({ id: ID, made: '1970-01-01T00:00:00.000Z', changed: '1970-01-01T00:00:00.000Z', kind: 'note', kindBy: '', title: '', shelf: '', sortedBy: 'app',
      pinned: false, movedOn: '', archived: '', binned: '', became: [], becameNote: '', filedNote: '', from: 'mac', place: null, grewFrom: '', cameFrom: '', cameAs: '', becamePages: [], project: '', nowProject: '', becameProject: '', takenFrom: '', startedFrom: '', startedName: '', stage: null, wallColor: '', stages: [], files: [], tint: '', captions: {}, sticker: '', color: '', edge: '', text: '' });
  });
  it('a kind he picked, and where its words were taken from: written only when they say something', () => {
    const P = '20261221-090000-proj';
    const file = writeScrap({ id: ID, text: 'x', kindBy: 'you', takenFrom: P });
    expect(file).toContain('\nkind_by: you\n');
    expect(file).toContain(`\ntaken_from: ${P}\n`);
    expect(readScrap(file)).toMatchObject({ kindBy: 'you', takenFrom: P });
    expect(writeScrap({ id: ID, text: 'x' })).not.toMatch(/kind_by|taken_from/);
    expect(tidy({ id: ID, kindBy: 'Mother', takenFrom: ID })).toMatchObject({ kindBy: '', takenFrom: '' });
    expect(tidy({ id: ID, kind: 'project', takenFrom: P }).takenFrom).toBe('');
  });
  it('where it started (handoff 26): became_project on a note, started_from and started_name on a project, through the file', () => {
    const P = '20261221-090000-proj';
    const note = readScrap(writeScrap({ id: ID, text: 'x', becameProject: P }));
    expect(note.becameProject).toBe(P);
    expect(writeScrap({ id: ID, text: 'x', becameProject: P })).toContain(`\nbecame_project: ${P}\n`);
    const text = writeScrap({ id: P, kind: 'project', title: 'Zine', startedFrom: ID, startedName: 'Cover: ideas\nmore' });
    expect(text).toContain(`\nstarted_from: ${ID}\nstarted_name: "Cover: ideas more"\n`);
    expect(readScrap(text)).toMatchObject({ startedFrom: ID, startedName: 'Cover: ideas more' });
  });
  it('where it started: only on the right kind, never itself, never a bad id; nothing written when empty', () => {
    expect(tidy({ id: ID, kind: 'project', becameProject: '20261221-090000-proj' }).becameProject).toBe('');
    expect(tidy({ id: ID, becameProject: ID }).becameProject).toBe('');
    expect(tidy({ id: ID, becameProject: 'nope' }).becameProject).toBe('');
    expect(tidy({ id: ID, startedFrom: '20261221-090000-note', startedName: 'x' })).toMatchObject({ startedFrom: '', startedName: '' });
    expect(tidy({ id: ID, kind: 'project', startedFrom: ID, startedName: 'x' })).toMatchObject({ startedFrom: '', startedName: '' });
    expect(tidy({ id: ID, kind: 'project', startedName: 'x' }).startedName).toBe('');
    expect(writeScrap({ id: ID, text: 'x' })).not.toMatch(/became_project|started_from|started_name/);
  });
  it('carries the old sticker lines through untouched, as one short line each', () => {
    expect(tidy({ id: ID, sticker: 'oval', color: 'lime', edge: 'both' })).toMatchObject({ sticker: 'oval', color: 'lime', edge: 'both' });
    expect(tidy({ id: ID, sticker: 'star', color: 'magenta', edge: 'gold' })).toMatchObject({ sticker: 'star', color: 'magenta', edge: 'gold' });
    expect(tidy({ id: ID, sticker: 'a\nb', color: 'x'.repeat(30), edge: undefined })).toMatchObject({ sticker: 'a b', color: 'x'.repeat(20), edge: '' });
  });
  it('sticker picks go through the file and back', () => {
    const text = writeScrap({ id: ID, text: 'x', sticker: 'cloud', color: 'pink', edge: 'dark' });
    expect(text).toContain('\nfrom: mac\nplace:\ngrew_from:\nproject:\nfiles:\nsticker: cloud\ncolor: pink\nedge: dark\n---\n');
    expect(readScrap(text)).toMatchObject({ sticker: 'cloud', color: 'pink', edge: 'dark' });
    expect(writeScrap({ id: ID, text: 'x' })).toContain('\nsticker:\ncolor:\nedge:\n---');
  });
  it('points is a kind of its own: kept through the file and back', () => {
    const points = { ...base, kind: 'points', text: 'Looks\n- fog\n- neon' };
    expect(tidy(points).kind).toBe('points');
    expect(readScrap(writeScrap(points), `${ID}.md`).kind).toBe('points');
    expect(writeScrap(points)).toContain('\nkind: points\n');
    expect(tidy({ ...base, kind: 'bullets' }).kind).toBe('note');
  });
  it('archived: the time it went in the archive, through the file and back; empty or bad is not archived', () => {
    const text = writeScrap({ ...base, archived: '2026-12-06T12:00:00.000Z' });
    expect(text).toContain('\nmoved_on: 2026-12-03T10:00:00.000Z\narchived: 2026-12-06T12:00:00.000Z\nfiled_note:\nbecame:');
    expect(readScrap(text, `${ID}.md`).archived).toBe('2026-12-06T12:00:00.000Z');
    expect(writeScrap({ id: ID, text: 'x' })).toContain('\narchived:\n');
    expect(tidy({ id: ID, archived: 'someday' }).archived).toBe('');
    expect(tidy({ id: ID, archived: '' }).archived).toBe('');
    expect(readScrap('---\nid: 20261202-140812-x7k2\n---\nold file').archived).toBe('');
  });
  it('onWall: not checked off and not archived', () => {
    expect(onWall({ movedOn: '', archived: '' })).toBe(true);
    expect(onWall({})).toBe(true);
    expect(onWall({ movedOn: '2026-12-03T10:00:00.000Z', archived: '' })).toBe(false);
    expect(onWall({ movedOn: '', archived: '2026-12-06T12:00:00.000Z' })).toBe(false);
  });
  it('refuses a scrap with no good id', () => {
    expect(tidy(null)).toBe(null);
    expect(tidy({ id: 'x' })).toBe(null);
  });
  it('cleans odd values', () => {
    const s = tidy({ id: ID, made: 'nope', changed: 'also nope', kind: 'poster', sortedBy: 'cat', pinned: 'yes', movedOn: 'bad', became: 'Video, video ,, Shoot',
      becameNote: 'line\nbreak', from: 'fax', shelf: `${'x'.repeat(50)}\n`, text: 'a\r\nb\rc' });
    expect(s.made).toBe('1970-01-01T00:00:00.000Z');
    expect(s.changed).toBe(s.made);
    expect(s.kind).toBe('note');
    expect(s.sortedBy).toBe('app');
    expect(s.pinned).toBe(false);
    expect(s.movedOn).toBe('');
    expect(s.became).toEqual(['video', 'shoot']);
    expect(s.becameNote).toBe('line break');
    expect(s.from).toBe('mac');
    expect(s.shelf).toHaveLength(40);
    expect(s.text).toBe('a\nb\nc');
  });
  it('keeps at most 8 things it became, and strips header marks', () => {
    const s = tidy({ id: ID, became: Array.from({ length: 12 }, (_, i) => `w${i}`), shelf: '--- sneaky' });
    expect(s.became).toHaveLength(8);
    expect(s.shelf).toBe('sneaky');
  });
});

describe('write and read', () => {
  it('round trips every field', () => {
    const text = writeScrap(base);
    expect(text.startsWith('---\nid: 20261202-140812-x7k2\n')).toBe(true);
    expect(text).toContain('became: video, newsletter\n');
    expect(text.endsWith('- [x] gels\n')).toBe(true);
    expect(readScrap(text)).toEqual(tidy(base));
  });
  it('writes empty fields bare and an empty body', () => {
    const text = writeScrap({ id: ID, made: base.made });
    expect(text).toContain('\nshelf:\n');
    expect(text.endsWith('---\n')).toBe(true);
    expect(readScrap(text).text).toBe('');
  });
  it('keeps a trailing newline the words already have', () => {
    const text = writeScrap({ ...base, text: 'one\n' });
    expect(text.endsWith('one\n')).toBe(true);
  });
  it('refuses to write without an id', () => {
    expect(() => writeScrap({})).toThrow('id');
  });
  it('reads a header with an odd line and Windows line ends', () => {
    const s = readScrap(`---\r\nid: ${ID}\r\nnonsense\r\nkind: page\r\n---\r\nHi: there\r\n`);
    expect(s.kind).toBe('page');
    expect(s.text).toBe('Hi: there');
  });
  it('a value with a colon keeps it', () => {
    expect(readScrap(writeScrap({ ...base, becameNote: 'https://x.com/a' })).becameNote).toBe('https://x.com/a');
  });
  it('a file with no header becomes a note when its name gives the id', () => {
    expect(readScrap('  just words  ', ID)).toMatchObject({ id: ID, text: 'just words', kind: 'note', from: 'mac' });
    expect(readScrap('just words')).toBe(null);
    expect(readScrap(null)).toBe(null);
  });
  it('uses the file name when the header has no id', () => {
    expect(readScrap('---\nkind: list\n---\nx', ID).id).toBe(ID);
    expect(readScrap('---\nkind: list\n---\nx')).toBe(null);
  });
});

describe('where he dragged it', () => {
  const ID = '20261202-140812-x7k2';
  it('a number goes through the file and back', () => {
    const text = writeScrap({ id: ID, place: 1764932400000.5, text: 'Hi' });
    expect(text).toContain('\nplace: 1764932400000.5\n');
    expect(readScrap(text).place).toBe(1764932400000.5);
    expect(readScrap(writeScrap({ id: ID, place: 0, text: 'x' })).place).toBe(0);
    expect(readScrap(writeScrap({ id: ID, place: -12, text: 'x' })).place).toBe(-12);
  });
  it('never moved, or nonsense, is empty', () => {
    expect(writeScrap({ id: ID, text: 'x' })).toContain('\nplace:\n');
    expect(readScrap(writeScrap({ id: ID, text: 'x' })).place).toBe(null);
    expect(tidy({ id: ID, place: 'soon' }).place).toBe(null);
    expect(tidy({ id: ID, place: '' }).place).toBe(null);
    expect(tidy({ id: ID, place: Infinity }).place).toBe(null);
    expect(tidy({ id: ID, place: '42' }).place).toBe(42);
  });
  it('an old file with no place line still reads', () => {
    expect(readScrap(`---\nid: ${ID}\nkind: note\n---\nOld words`).place).toBe(null);
  });
});

describe('grew_from: the note a page grew from', () => {
  const NOTE = '20261202-140000-n0te';
  it('goes through the file and back', () => {
    const text = writeScrap({ id: ID, kind: 'page', text: 'x', grewFrom: NOTE });
    expect(text).toContain(`\nplace:\ngrew_from: ${NOTE}\nproject:\nfiles:\n`);
    expect(readScrap(text).grewFrom).toBe(NOTE);
  });
  it('is empty when never set, and stays empty through the file', () => {
    expect(tidy({ id: ID }).grewFrom).toBe('');
    expect(readScrap(writeScrap({ id: ID, text: 'x' })).grewFrom).toBe('');
  });
  it('drops anything that is not an id, and never points at itself', () => {
    expect(tidy({ id: ID, grewFrom: 'nonsense' }).grewFrom).toBe('');
    expect(tidy({ id: ID, grewFrom: 42 }).grewFrom).toBe('');
    expect(tidy({ id: ID, grewFrom: ID }).grewFrom).toBe('');
    expect(readScrap(`---\nid: ${ID}\ngrew_from: ../evil\n---\nx`).grewFrom).toBe('');
  });
});

describe('files: the photos and files on a note', () => {
  const A = `${ID}-1-beach.jpg`;
  const B = `${ID}-2-call-sheet.pdf`;
  it('go through the file and back, in order', () => {
    const text = writeScrap({ id: ID, text: 'x', files: [A, B] });
    expect(text).toContain(`\nfiles: ${A}, ${B}\n`);
    expect(readScrap(text).files).toEqual([A, B]);
  });
  it('none: an empty line and an empty list', () => {
    expect(tidy({ id: ID }).files).toEqual([]);
    expect(readScrap(writeScrap({ id: ID, text: 'x' })).files).toEqual([]);
  });
  it('drops names that are not stored names (paths, dots, other text), and repeats', () => {
    expect(tidy({ id: ID, files: ['../secret', 'beach.jpg', A, A, 7] }).files).toEqual([A]);
    expect(readScrap(`---\nid: ${ID}\nfiles: ../../etc/passwd, ${B}\n---\nx`).files).toEqual([B]);
  });
  it('keeps at most 20', () => {
    const many = Array.from({ length: 25 }, (_, i) => `${ID}-${i + 1}-f.txt`);
    expect(tidy({ id: ID, files: many }).files).toHaveLength(20);
  });
});

// Handoff 12: a page made from another page's phase, and the page that made it, each keep a plain line.
describe('the thread lines', () => {
  const A = '20261212-090000-aaaa';
  const B = '20261212-100000-bbbb';
  it('go through the file and back, only where they are set', () => {
    const child = writeScrap({ id: B, kind: 'page', cameFrom: A, cameAs: 'Shoot', text: 'x' });
    expect(child).toContain('\ngrew_from:\ncame_from: 20261212-090000-aaaa\ncame_as: shoot\nproject:\n');
    expect(readScrap(child)).toMatchObject({ cameFrom: A, cameAs: 'shoot', becamePages: [] });
    const parent = writeScrap({ id: A, kind: 'page', becamePages: [B, B, 'not-an-id', A], text: 'y' });
    expect(parent).toContain('\ngrew_from:\nbecame_pages: 20261212-100000-bbbb\nproject:\n');
    expect(readScrap(parent)).toMatchObject({ cameFrom: '', cameAs: '', becamePages: [B] });
    expect(writeScrap({ id: A, text: 'z' })).not.toMatch(/came_from|came_as|became_pages/);
  });
  it('a page never comes from itself, and came_as needs a came_from', () => {
    expect(tidy({ id: A, cameFrom: A, cameAs: 'shoot' })).toMatchObject({ cameFrom: '', cameAs: '' });
    expect(tidy({ id: A, cameAs: 'shoot' }).cameAs).toBe('');
    expect(tidy({ id: A, cameFrom: B, cameAs: 'x'.repeat(60) }).cameAs).toHaveLength(40);
    expect(tidy({ id: A, becamePages: 'a, b' }).becamePages).toEqual([]);
  });
});
