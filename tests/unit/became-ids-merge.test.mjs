import { describe, expect, it } from 'vitest';
import { BECAME, addBecame, archive, becameLine, bringBack, dropBecame, isKnown, labelOf, moveOn, unarchive } from '../../ui/logic/became.mjs';
import { edited, newId, newScrap } from '../../ui/logic/ids.mjs';
import { mergeCopies } from '../../ui/logic/merge.mjs';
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
  it('checks off and brings back', () => {
    const m = moveOn({ ...base, pinned: true }, T);
    expect(m).toMatchObject({ movedOn: T, pinned: false, changed: T });
    expect(bringBack(m, T).movedOn).toBe('');
  });
  it('archives (off the wall, unpinned) and restores, keeping everything else', () => {
    const a = archive({ ...base, pinned: true, became: ['video'] }, T);
    expect(a).toMatchObject({ archived: T, pinned: false, changed: T, became: ['video'], text: base.text });
    const back = unarchive(a, '2026-12-07T09:00:00.000Z');
    expect(back).toMatchObject({ archived: '', changed: '2026-12-07T09:00:00.000Z', pinned: false, became: ['video'] });
    expect(unarchive(base, T).archived).toBe('');
    expect(archive({ ...base, movedOn: T }, T).movedOn).toBe(T);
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
      expect(got.extra.text.startsWith('old words\n\n(The other copy')).toBe(true);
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
