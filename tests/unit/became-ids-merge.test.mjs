import { describe, expect, it } from 'vitest';
import { BECAME, addBecame, archive, becameFrom, becameLine, shortLabel, closedAt, dropBecame, isClosed, isKnown, labelOf, unarchive } from '../../ui/logic/became.mjs';
import { edited, newId, newScrap } from '../../ui/logic/ids.mjs';
import { joinSave, mergeCopies, oneOfTwo } from '../../ui/logic/merge.mjs';
import { isId, tidy } from '../../ui/logic/scrap-format.mjs';

const T = '2026-12-02T15:00:00.000Z';
const base = tidy({ id: '20261202-140000-aaaa', made: T, text: 'idea' });

describe('became', () => {
  it('knows its answers and labels', () => {
    expect(BECAME.map((b) => b.id)).toContain('video');
    expect(isKnown('video')).toBe(true);
    expect(isKnown('zine')).toBe(false);
    expect(labelOf('client job')).toBe('A client job');
    expect(labelOf('zine')).toBe('zine');
    expect(labelOf(undefined)).toBe('');
  });
  it('adds once, tidied, and drops', () => {
    const a = addBecame(base, '  Video ', T);
    expect(a.became).toEqual(['video']);
    expect(a.changed).toBe(T);
    expect(addBecame(a, 'video', T)).toBe(a);
    expect(addBecame(a, '   ', T)).toBe(a);
    expect(addBecame(a, 'a, b\nc', T).became).toEqual(['video', 'a b c']);
    expect(dropBecame(a, 'video', T).became).toEqual([]);
    expect(dropBecame(a, 'shoot', T)).toBe(a);
    expect(addBecame(a, null, T)).toBe(a);
  });
  // One way to close (Starky, 2026-12-07): the Done button is gone; notes it checked off count as archived.
  it('a note is closed when archived or checked off with the old Done button', () => {
    expect(isClosed({ ...base, archived: T })).toBe(true);
    expect(isClosed({ ...base, movedOn: T })).toBe(true);
    expect(isClosed(base)).toBe(false);
    expect(isClosed(undefined)).toBe(false);
  });
  it('closedAt is when it was archived, else when it was checked off, else empty', () => {
    expect(closedAt({ ...base, archived: T, movedOn: '2026-11-01T00:00:00.000Z' })).toBe(T);
    expect(closedAt({ ...base, movedOn: T })).toBe(T);
    expect(closedAt(base)).toBe('');
    expect(closedAt(null)).toBe('');
  });
  it('becameFrom puts the ticked rings in their order, his own words after, with no repeats', () => {
    expect(becameFrom(['post', 'zine', 'shoot', 'post'])).toEqual(['shoot', 'post', 'zine']);
    expect(becameFrom(['Zine', 'mural'])).toEqual(['zine', 'mural']);
    expect(becameFrom([])).toEqual([]);
    expect(becameFrom(undefined)).toEqual([]);
    expect(becameFrom(['', '  ', null])).toEqual([]);
    expect(becameFrom(Array.from({ length: 12 }, (_, i) => `w${i}`))).toHaveLength(8);
  });
  it('archives (off the wall, unpinned) and restores, keeping everything else', () => {
    const a = archive({ ...base, pinned: true, became: ['video'] }, T);
    expect(a).toMatchObject({ archived: T, pinned: false, changed: T, became: ['video'], text: base.text });
    const back = unarchive(a, '2026-12-07T09:00:00.000Z');
    expect(back).toMatchObject({ archived: '', changed: '2026-12-07T09:00:00.000Z', pinned: false, became: ['video'] });
    expect(unarchive(base, T).archived).toBe('');
    expect(archive({ ...base, movedOn: T }, T).movedOn).toBe(T);
  });
  it('archives with where it went and what it became, as answered in the popup', () => {
    const a = archive({ ...base, became: ['video'] }, T, 'On the site', ['post', 'shoot']);
    expect(a).toMatchObject({ filedNote: 'On the site', became: ['shoot', 'post'] });
    expect(archive({ ...base, became: ['video'] }, T, '', []).became).toEqual([]);
  });
  it('restoring an old checked-off note puts it back on the wall', () => {
    expect(unarchive({ ...base, movedOn: T }, T)).toMatchObject({ movedOn: '', archived: '' });
  });
  it('the short name under a ring', () => {
    expect(shortLabel('shoot')).toBe('Shoot');
    expect(shortLabel('app change')).toBe('App change');
    expect(shortLabel('zine')).toBe('Zine');
    expect(shortLabel('')).toBe('');
  });
  it('says what it became', () => {
    expect(becameLine(base)).toBe('');
    expect(becameLine({ ...base, became: ['video'] })).toBe('Became a video');
    expect(becameLine({ ...base, became: ['shoot', 'app change', 'zine'] })).toBe('Became a shoot, an app change and zine');
  });
});

describe('ids', () => {
  it('makes a time id with four letters', () => {
    const id = newId(new Date(T), () => 0);
    expect(id).toBe('20261202-150000-aaaa');
    expect(isId(newId(new Date(T), () => 0.9999))).toBe(true);
    expect(isId(newId(new Date(T)))).toBe(true);
  });
  it('makes a new scrap, sorted and trimmed', () => {
    const s = newScrap('\n\nreel cut  \n', { date: new Date(T), random: () => 0.5, from: 'phone' });
    expect(s).toMatchObject({ text: 'reel cut', shelf: 'Video', kind: 'note', from: 'phone', made: T, changed: T });
    expect(s.archived).toBe('');
    expect(newScrap(null, { date: new Date(T) }).text).toBe('');
    expect(newScrap('a\r\nb', { date: new Date(T) }).from).toBe('mac');
  });
  it('a scrap typed with List on is a list, even with one item', () => {
    expect(newScrap('- [ ] call the lab', { date: new Date(T), kind: 'list' }).kind).toBe('list');
    expect(newScrap('- [ ] call the lab', { date: new Date(T) }).kind).toBe('note');
    expect(newScrap('', { date: new Date(T), kind: 'list' }).kind).toBe('note');
    expect(newScrap('plain words', { date: new Date(T), kind: 'nonsense' }).kind).toBe('note');
  });
  it('a one-item list stays a list when ticked', () => {
    const one = newScrap('Lab\n- [ ] call', { date: new Date(T), kind: 'list' });
    expect(edited(one, 'Lab\n- [x] call', new Date(T)).kind).toBe('list');
  });
  it('edits follow the words', () => {
    expect(edited(base, 'idea', new Date(T))).toBe(base);
    const e = edited(base, '- [ ] a\n- [ ] b', new Date('2026-12-03T00:00:00Z'));
    expect(e).toMatchObject({ kind: 'list', shelf: 'Lists & errands', changed: '2026-12-03T00:00:00.000Z' });
    expect(edited({ ...base, kind: 'page' }, 'short', new Date(T)).kind).toBe('page');
  });
});

describe('mergeCopies', () => {
  const make = () => 'new-id';
  const older = { ...base, changed: '2026-12-02T10:00:00.000Z', text: 'old words' };
  const newer = { ...base, changed: '2026-12-02T11:00:00.000Z', text: 'new words', pinned: true };
  it('one side missing', () => {
    expect(mergeCopies(null, newer, make)).toEqual({ keep: newer, extra: null });
    expect(mergeCopies(newer, null, make)).toEqual({ keep: newer, extra: null });
    expect(mergeCopies(null, undefined, make)).toEqual({ keep: null, extra: null });
  });
  it('the newer wins and the older words come back', () => {
    for (const [a, b] of [[older, newer], [newer, older]]) {
      const got = mergeCopies(a, b, make);
      expect(got.keep).toBe(newer);
      expect(got.extra).toMatchObject({ id: 'new-id', pinned: false });
      expect(got.extra).toMatchObject({ text: 'old words', title: 'old words (other copy)' }); // says so on its card, his words as they were
    }
  });
  it('same words, or empty older words: nothing extra', () => {
    expect(mergeCopies({ ...older, text: 'same' }, { ...newer, text: 'same' }, make).extra).toBe(null);
    expect(mergeCopies({ ...older, text: '  ' }, newer, make).extra).toBe(null);
  });
  it('a tie keeps the local copy', () => {
    expect(mergeCopies({ ...older, text: 'L' }, { ...older, text: 'R' }, make).keep.text).toBe('L');
  });
});

describe('joinSave: a save from a note left open', () => {
  const open = { id: 'a', text: 'start', changed: '2026-12-24T10:00:00.000Z', pinned: true };
  const mine = { ...open, text: 'typed here', changed: '2026-12-24T12:00:00.000Z' };
  const came = { ...open, text: 'from the phone', changed: '2026-12-24T11:00:00.000Z' };
  const id = () => 'b';
  it('keeps a version that came in since as the other copy', () => {
    const { keep, extra } = joinSave(mine, came, open.changed, id);
    expect(keep).toBe(mine);
    expect(extra).toMatchObject({ id: 'b', pinned: false, changed: came.changed });
    expect(extra).toMatchObject({ text: 'from the phone', title: 'from the phone (other copy)' });
  });
  it('makes no copy when nothing came in, or it is not known', () => {
    for (const [stored, from] of [[open, open.changed], [null, open.changed], [came, ''], [came, undefined], [mine, open.changed]]) {
      expect(joinSave(mine, stored, from, id)).toEqual({ keep: mine, extra: null });
    }
  });
  it('makes no copy of the same words or of an empty note', () => {
    expect(joinSave(mine, { ...came, text: mine.text }, open.changed, id).extra).toBe(null);
    expect(joinSave(mine, { ...came, text: ' \n' }, open.changed, id).extra).toBe(null);
  });
  it('keeps his save even when the other device’s clock is ahead', () => {
    expect(joinSave(mine, { ...came, changed: '2027-01-01T00:00:00.000Z' }, open.changed, id).keep).toMatchObject({ text: mine.text, changed: '2027-01-01T00:00:00.001Z' }); // and it counts as the newest everywhere
  });
});

describe('oneOfTwo', () => {
  const copy = (text, changed) => ({ ...newScrap(text, { date: new Date('2026-12-02T14:00:00Z') }), changed });
  const make = () => '20261202-140000-made';
  it('keeps the newest and saves words only the older one has', () => {
    const [a, b] = [copy('old words', '2026-12-02T14:00:00.000Z'), copy('new words', '2026-12-02T15:00:00.000Z')];
    const { keep, extras } = oneOfTwo([a, b], make);
    expect(keep).toBe(b);
    expect(extras).toHaveLength(1);
    expect(extras[0].id).toBe(make());
    expect(extras[0].text).toContain('old words');
    expect(oneOfTwo([b, a], make).keep).toBe(b);
  });
  it('needs no copy when the newest has the same words and more', () => expect(oneOfTwo([copy('lab', '1'), copy('call the lab', '2')], make).extras).toEqual([]));
  it('keeps the first when both were changed at the same time', () => {
    const [a, b] = [copy('same', '1'), copy('same', '1')];
    expect(oneOfTwo([a, b], make)).toEqual({ keep: a, extras: [] });
  });
  it('gives nothing for none', () => expect(oneOfTwo([], make)).toEqual({ keep: null, extras: [] }));
});
