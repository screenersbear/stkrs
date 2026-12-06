import { describe, expect, it } from 'vitest';
import { changedPaths, commitMessage, conflicted, gonePaths, nextLookMs, remoteHead } from '../../engine/logic/git-parse.mjs';
import { APP, lessonsFor, statusOf } from '../../engine/logic/mother-notes.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { NOTES, OLD_NOTES, notesFolder } from '../../engine/logic/folders.mjs';
import { join } from 'node:path';

const ID = '20261202-140000-aaaa';
const at = '2026-12-02T15:00:00.000Z';

describe('git-parse', () => {
  it('changed paths, renames and quotes', () => {
    expect(changedPaths(' M scraps/a.md\n?? scraps/b.md\nR  scraps/c.md -> scraps/d.md\n D "scraps/e f.md"\n')).toEqual(['scraps/a.md', 'scraps/b.md', 'scraps/d.md', 'scraps/e f.md']);
    expect(changedPaths('')).toEqual([]);
    expect(changedPaths(null)).toEqual([]);
  });
  it('main on GitHub', () => {
    const sha = 'a'.repeat(40);
    expect(remoteHead(`${sha}\trefs/heads/main\n`)).toBe(sha);
    expect(remoteHead(`${sha}\trefs/heads/other`)).toBe(null);
    expect(remoteHead('')).toBe(null);
    expect(remoteHead(undefined)).toBe(null);
  });
  it('conflicted files', () => {
    expect(conflicted('scraps/a.md\n\n  README.md \n')).toEqual(['scraps/a.md', 'README.md']);
    expect(conflicted(null)).toEqual([]);
  });
  it('which paths were thrown away', () => {
    expect(gonePaths(' D scraps/a.md\nD  scraps/b.md\n M scraps/c.md\n?? scraps/d.md\n D "scraps/e f.md"\n')).toEqual(['scraps/a.md', 'scraps/b.md', 'scraps/e f.md']);
    expect(gonePaths('')).toEqual([]);
    expect(gonePaths(undefined)).toEqual([]);
  });
  it('a commit message that tells a throw-away from a new scrap', () => {
    expect(commitMessage(['stkrs/scraps/a.md'], 'the Mac', ['stkrs/scraps/a.md'])).toBe('From the Mac: 1 thrown away');
    expect(commitMessage(['stkrs/scraps/a.md', 'stkrs/scraps/b.md', 'stkrs/scraps/c.md'], 'the Mac', ['stkrs/scraps/c.md'])).toBe('From the Mac: 2 scraps, 1 thrown away');
    expect(commitMessage(['stkrs/scraps/a.md', 'stkrs/files/20261206-191000-abcd-1-beach.jpg'])).toBe('From the Mac: 1 scrap, 1 file');
    expect(commitMessage(['stkrs/files/a.jpg', 'stkrs/files/b.pdf'])).toBe('From the Mac: 2 files');
    expect(commitMessage(['stkrs/scraps/a.md', 'stkrs/scraps/b.md'], 'the Mac', ['stkrs/scraps/a.md', 'stkrs/scraps/b.md'])).toBe('From the Mac: 2 thrown away');
    expect(commitMessage(['stkrs/scraps/a.md'], 'the Mac', ['README.md'])).toBe('From the Mac: 1 scrap');
  });
  it('a commit message', () => {
    expect(commitMessage(['stkrs/scraps/a.md'])).toBe('From the Mac: 1 scrap');
    expect(commitMessage(['stkrs/scraps/a.md', 'stkrs/scraps/b.md', 'README.md'], 'Mother')).toBe('From Mother: 2 scraps');
    expect(commitMessage(['README.md'])).toBe('From the Mac');
    expect(commitMessage(undefined)).toBe('From the Mac');
  });
  it('looks every 4 seconds, easing to 8 when quiet, so the phone\'s scrap lands within seconds', () => {
    expect(nextLookMs(0)).toBe(4000);
    expect(nextLookMs(5)).toBe(4000);
    expect(nextLookMs(6)).toBe(5000);
    expect(nextLookMs(9)).toBe(8000);
    expect(nextLookMs(100)).toBe(8000);
    expect(nextLookMs('x')).toBe(4000);
    expect(nextLookMs(-4)).toBe(4000);
  });
});

describe('mother notes', () => {
  const before = tidy({ id: ID, shelf: 'Video', became: ['video'] });
  it('who it is', () => {
    expect(APP.id).toBe('stkrs');
  });
  it('a lesson for each new thing it became, never his words', () => {
    const after = tidy({ id: ID, shelf: 'Video', became: ['video', 'app change'], text: 'secret words' });
    const got = lessonsFor(before, after, at);
    expect(got).toEqual([{ v: 1, at, kind: 'lesson', id: `became:${ID}:app-change`, topic: 'notes', text: 'A scrap from the Video shelf became an app change.' }]);
    expect(JSON.stringify(got)).not.toContain('secret');
  });
  it('a new scrap, a scrap with no shelf, and nothing new', () => {
    expect(lessonsFor(null, tidy({ id: ID, became: ['shoot'] }), at)[0].text).toBe('A scrap from the ideas became a shoot.');
    expect(lessonsFor(before, before, at)).toEqual([]);
    expect(lessonsFor(before, null, at)).toEqual([]);
  });
  it('checking off', () => {
    const moved = { ...before, movedOn: at };
    expect(lessonsFor(before, moved, at).at(-1).text).toMatch(/once it moved on/);
    expect(lessonsFor(tidy({ id: ID }), tidy({ id: ID, movedOn: at }), at)[0].text).toMatch(/without it becoming anything/);
    expect(lessonsFor(moved, moved, at)).toEqual([]);
  });
  it('the status: counts only', () => {
    const list = [tidy({ id: ID, pinned: true }), tidy({ id: '20261202-140001-aaaa', movedOn: at, became: ['video'] })];
    expect(statusOf({ scraps: list, sync: { lastPull: 'p', error: 'e' }, at })).toEqual({ app: 'stkrs', at, scraps: 2, live: 1, pinned: 1, movedOn: 1, archived: 0, became: 1,
      lastPull: 'p', lastPush: null, error: 'e', line: '1 loose scrap. e' });
    const put = [...list, tidy({ id: '20261202-140002-bbbb', archived: at })];
    expect(statusOf({ scraps: put, at })).toMatchObject({ scraps: 3, live: 1, movedOn: 1, archived: 1, line: '1 loose scrap, syncing with your phone' });
    expect(statusOf({ at })).toMatchObject({ scraps: 0, lastPull: null, error: '', line: '0 loose scraps, syncing with your phone' });
    expect(statusOf({ at, syncs: false }).line).toBe('0 loose scraps, on this Mac only');
  });
});

describe('notesFolder', () => {
  const only = (...there) => (p) => there.includes(p);
  it('uses ~/Documents/STKRS', () => {
    expect(notesFolder('/Users/s', only('/Users/s/Documents/STKRS'))).toBe('/Users/s/Documents/STKRS');
    expect(notesFolder('/Users/s', only('/Users/s/Documents/STKRS', '/Users/s/Documents/Bandwagon'))).toBe('/Users/s/Documents/STKRS');
  });
  it('keeps the old Bandwagon folder until it has moved', () => {
    expect(notesFolder('/Users/s', only('/Users/s/Documents/Bandwagon'))).toBe('/Users/s/Documents/Bandwagon');
  });
  it('a new Mac with neither gets the new name', () => {
    expect(notesFolder('/Users/s', only())).toBe('/Users/s/Documents/STKRS');
    expect(NOTES).toBe('STKRS');
    expect(OLD_NOTES).toBe('Bandwagon');
  });
  it('bad input still gives a path, never a crash', () => {
    expect(notesFolder(undefined, only())).toBe(join('Documents', 'STKRS'));
    expect(notesFolder(null, only('Documents/Bandwagon'))).toBe('Documents/Bandwagon');
  });
});
