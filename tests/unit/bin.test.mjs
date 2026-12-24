// The Bin (2026-12-24): what he deletes waits 30 days, and every delete can be taken back.
import { describe, expect, it } from 'vitest';
import { BIN_DAYS, binned, daysLeft, ownUpdates, putBack, sortBin, timeUp, unbinned, updatesPage } from '../../ui/logic/bin.mjs';
import { binHtml, binSettingsHtml, emptyAsk } from '../../ui/logic/bin-html.mjs';
import { deleteAsk } from '../../ui/logic/hold-html.mjs';
import { readScrap, tidy, writeScrap } from '../../ui/logic/scrap-format.mjs';
import { statusOf } from '../../engine/logic/mother-notes.mjs';

const A = '20261201-100000-aaaa';
const B = '20261201-100001-bbbb';
const P = '20261201-100002-pppp';
const at = (day, hour = 10) => `2026-12-${String(day).padStart(2, '0')}T${hour}:00:00.000Z`;
const note = (over = {}) => tidy({ id: A, made: at(1), changed: at(1), text: 'Made-up words', ...over });

describe('the Bin', () => {
  it('marks a note with the day it went, kept in its own file, and takes the mark off again', () => {
    const gone = binned(note(), at(2));
    expect(gone).toMatchObject({ binned: at(2), changed: at(2), text: 'Made-up words' });
    expect(writeScrap(gone)).toContain(`\nbinned: ${at(2)}\n`);
    expect(readScrap(writeScrap(gone))).toEqual(gone);
    expect(writeScrap(note())).not.toContain('binned');
    expect(unbinned(gone, at(3))).toMatchObject({ binned: '', changed: at(3) });
    expect(tidy({ id: A, binned: 'nonsense' }).binned).toBe('');
  });
  it('is apart from the notes in use, the newest first', () => {
    const [a, b, c] = [binned(note(), at(2)), binned(note({ id: B }), at(3)), note({ id: P })];
    expect(sortBin([a, b, c])).toEqual({ live: [c], bin: [b, a] });
    expect(sortBin(undefined)).toEqual({ live: [], bin: [] });
  });
  it('keeps each one 30 days', () => {
    const gone = binned(note(), at(1));
    const day = 86_400_000;
    const start = Date.parse(at(1));
    expect(BIN_DAYS).toBe(30);
    expect(daysLeft(gone, start)).toBe(30);
    expect(daysLeft(gone, start + 29.5 * day)).toBe(1);
    expect(timeUp([gone], start + 30 * day - 1)).toEqual([]);
    expect(timeUp([gone], start + 30 * day)).toEqual([gone]);
    expect(timeUp(undefined, start)).toEqual([]);
  });
  it('is not counted among his notes for Mother', () => {
    expect(statusOf({ scraps: [note(), binned(note({ id: B }), at(2))], at: at(3) })).toMatchObject({ scraps: 1, live: 1 });
  });
});

describe('Undo after a delete', () => {
  const was = note({ project: P, stage: { name: 'Idea', start: at(1) }, pinned: true });
  const wrote = { ...was, project: '', stage: null, changed: at(2) };
  it('brings back exactly what was there', () => {
    expect(putBack(was, null, binned(was, at(2)), at(3))).toEqual({ ...was, changed: at(3) });
    expect(putBack(was, null, null, at(3))).toEqual({ ...was, changed: at(3) });
    expect(putBack(was, wrote, wrote, at(3))).toEqual({ ...was, changed: at(3) });
    expect(putBack(binned(was, at(2)), null, binned(was, at(2)), at(3)).binned).toBe('');
  });
  it('keeps what he wrote since, and puts only its place back', () => {
    const newer = { ...wrote, text: 'New made-up words', pinned: false, changed: at(2, 12) };
    expect(putBack(was, wrote, newer, at(3))).toEqual({ ...newer, project: P, stage: was.stage, changed: at(3) });
    expect(putBack(was, null, newer, at(3)).text).toBe('New made-up words');
  });
});

describe('a project deleted while its notes stay', () => {
  const log = 'About it\n\n## Log\n\n### 2026-12-07 09:12 (-05:00)\nInterview booked\n';
  const project = (text = log, over = {}) => tidy({ id: P, kind: 'project', title: 'Made-up shoot', text, ...over });
  const how = { date: new Date(at(5)), random: () => 0, from: 'pc' };
  it('leaves the updates he wrote on it as a page', () => {
    const page = tidy(updatesPage(project(), B, how));
    expect(page).toMatchObject({ kind: 'page', title: 'Made-up shoot: updates', project: B, text: log, from: 'pc', made: at(5), changed: at(5), shelf: 'Ideas', sortedBy: 'you' });
    expect(updatesPage(project(log, { shelf: 'Video', title: 'x'.repeat(120) }), '', how)).toMatchObject({ shelf: 'Video', title: 'x'.repeat(120), project: '' });
    expect(updatesPage(project(), '', { date: new Date(at(5)) })).toMatchObject({ from: 'mac' });
  });
  it('leaves nothing when he wrote none (the app’s own lines do not count)', () => {
    expect(updatesPage(project('About it'), '', how)).toBe(null);
    expect(ownUpdates(project('## Log\n\n### 2026-12-07 09:12 (-05:00) · STKRS\nStarted as a line'))).toEqual([]);
    expect(ownUpdates(undefined)).toEqual([]);
  });
  it('says so before he picks', () => {
    const words = (p) => deleteAsk(p, [p, note({ project: P })]).picks[0].words;
    expect(words(project())).toBe('It goes back on the main wall, as it is. The updates you wrote on the project stay too, as a page.');
    expect(words(project('About it'))).toBe('It goes back on the main wall, as it is.');
  });
});

describe('the Bin, drawn', () => {
  const now = Date.parse(at(3));
  it('in Options: how many, and the way in', () => {
    expect(binSettingsHtml([])).toContain('Nothing in it. What you delete waits here 30 days, then goes for good.');
    expect(binSettingsHtml()).toContain('Nothing in it.');
    expect(binSettingsHtml([1])).toContain('1 thing you deleted.');
    expect(binSettingsHtml([1, 2])).toContain('2 things you deleted.');
    expect(binSettingsHtml([])).toContain('data-act="open-bin"');
  });
  it('lists each with its days left and Put back', () => {
    const html = binHtml([binned(note({ text: '<b>Pier</b>' }), at(2)), binned(note({ id: P, kind: 'project', title: 'Zine' }), '2026-11-03T11:00:00.000Z'), binned(note({ id: B, text: '' }), at(3))], now);
    expect(html).toContain('<b>&lt;b&gt;Pier&lt;/b&gt;</b><span>Goes in 29 days</span>');
    expect(html).toContain('<b>Zine</b><span>Project · Goes within a day</span>');
    expect(html).toContain('<b>Empty note</b><span>Goes in 30 days</span>');
    expect(html).toContain(`data-bin-back="${A}"`);
    expect(html).toContain('data-act="empty-bin"');
  });
  it('says when it is empty', () => {
    expect(binHtml([], now)).toContain('The Bin is empty.');
    expect(binHtml([], now)).not.toContain('empty-bin');
  });
  it('asks before emptying it', () => {
    expect(emptyAsk(1)).toEqual({ title: 'Empty the Bin?', words: '1 thing goes for good, from every device and your notes folder. This cannot be undone.', yes: 'Empty it', no: 'Not now' });
    expect(emptyAsk(3).words).toContain('3 things go for good');
  });
});
