// SHARING A NOTE (Starky, 2026-12-12: "add a share button and add options to share: pdf, a shareable card that's
// basically a jpeg, or a link"). Made-up notes only.
import { describe, it, expect } from 'vitest';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { cardNames, chunksOf, dayWords, logHeading, framesOf, hasLog, isShareName, logUpdates, PARTS, sharedNote, withLogWords, shareFileName, stripOf, wordsUnderTitle } from '../../ui/logic/share-note.mjs';
import { MOST_LINK, codeOfHash, fitsInLink, fromBase64Url, linkOf, noteOfPayload, payloadOf, toBase64Url } from '../../ui/logic/share-link.mjs';
import { paginate } from '../../ui/logic/share-layout.mjs';

const ID = '20261212-101500-abcd';
const PIER = `${ID}-1-pier.jpg`;
const PDF = `${ID}-2-call-sheet.pdf`;
const scrap = (over = {}) => tidy({ id: ID, made: '2026-12-12T10:15:00.000Z', text: 'Made-up beach shoot\nBring the long lens', ...over });

describe('wordsUnderTitle', () => {
  it('leaves out the first line when it is the title', () => {
    expect(wordsUnderTitle(scrap())).toBe('Bring the long lens');
  });
  it('keeps every line under his own title', () => {
    expect(wordsUnderTitle(scrap({ title: 'Pier day' }))).toBe('Made-up beach shoot\nBring the long lens');
  });
  it('keeps every item of a checklist called Checklist', () => {
    expect(wordsUnderTitle(scrap({ kind: 'list', text: '- [ ] tripod\n- [x] film' }))).toBe('- [ ] tripod\n- [x] film');
  });
  it("shares only a page's writing, never its log", () => {
    const text = 'A long page\nThe writing\n\n## Log\n\n### 2026-12-12 10:00 (+00:00)\nA private line';
    expect(wordsUnderTitle(scrap({ kind: 'page', text }))).toBe('The writing');
  });
  it('is empty for a note of only a photo, and for nothing', () => {
    expect(wordsUnderTitle(scrap({ text: '', files: [PIER] }))).toBe('');
    expect(wordsUnderTitle(undefined)).toBe('');
  });
  it('keeps every line when the first line is not the title', () => {
    expect(wordsUnderTitle({ kind: 'note', text: '   ', files: [PIER] })).toBe('');
  });
});

describe('sharedNote', () => {
  it('carries the title, words, kind, shelf, day and photos with captions', () => {
    const got = sharedNote(scrap({ shelf: 'Shoots & looks', files: [PIER, PDF], captions: { [PIER]: 'At the pier' } }));
    expect(got).toEqual({ title: 'Made-up beach shoot', words: 'Bring the long lens', kind: 'note', shelf: 'Shoots & looks', day: '2026-12-12', photos: [{ name: PIER, caption: 'At the pier' }], updates: [], part: 'both' });
  });
  it('fills in what is missing', () => {
    expect(sharedNote({ text: '', kind: 'odd', made: 'whenever' })).toEqual({ title: 'A note', words: '', kind: 'note', shelf: 'Ideas', day: '', photos: [], updates: [], part: 'both' });
    expect(sharedNote(undefined).title).toBe('A note');
  });
  it('gives a photo with no caption an empty one', () => {
    expect(sharedNote(scrap({ files: [PIER] })).photos).toEqual([{ name: PIER, caption: '' }]);
  });
});

describe('the update photos (a page\'s log)', () => {
  const B1 = `${ID}-3-board.jpg`;
  const B2 = `${ID}-4-board-2.png`;
  const B3 = `${ID}-5-light.jpg`;
  const B4 = `${ID}-6-wall.jpg`;
  const text = ['A long page', 'The writing', '', '## Log', '',
    '### 2026-12-11 18:30 (-05:00)', 'Second pass at the board.', `![b](../files/${B3})`, `![c](../files/${B4})`, '',
    '### 2026-12-10 09:12 (-05:00)', `![a](../files/${B1})`, `![a2](../files/${B2})`, `[sheet](../files/${PDF})`, '',
    '### 2026-12-09 09:00 (-05:00)', 'Only words here', '',
    '### 2026-12-08 08:00 (-05:00) · STKRS', `![x](../files/${PIER})`].join('\n');
  const page = scrap({ kind: 'page', text });
  it('keeps every update with words or a photo, the app lines too, newest first, with their day', () => {
    expect(logUpdates(page)).toEqual([
      { when: '11 Dec · 18:30', words: 'Second pass at the board.', photos: [B3, B4] },
      { when: '10 Dec · 9:12', words: '', photos: [B1, B2] },
      { when: '9 Dec · 9:00', words: 'Only words here', photos: [] },
      { when: '8 Dec · 8:00', words: '', photos: [PIER] },
    ]);
    expect(sharedNote(page).updates).toHaveLength(4);
    expect(sharedNote(page).words).toBe('The writing');
  });
  it('leaves out an update with only a file that is not a photo', () => {
    const only = scrap({ kind: 'page', text: `P\nW\n\n## Log\n\n### 2026-12-10 09:12 (-05:00)\n[sheet](../files/${PDF})` });
    expect(logUpdates(only)).toEqual([]);
    expect(hasLog(only)).toBe(false);
  });
  it('is none for a note without a log, for a note that is not a page, or nothing', () => {
    expect(logUpdates(scrap())).toEqual([]);
    expect(logUpdates({ ...page, kind: 'note' })).toEqual([]);
    expect(logUpdates(undefined)).toEqual([]);
    expect(hasLog(page)).toBe(true);
    expect(hasLog(scrap())).toBe(false);
  });
  it('puts the newest three on the strip, oldest first, and counts the rest', () => {
    expect(stripOf(logUpdates(page))).toEqual({ frames: [{ name: B2, when: '10 Dec' }, { name: B3, when: '11 Dec' }, { name: B4, when: '11 Dec' }], more: 2 });
    expect(stripOf(logUpdates(page), 5).more).toBe(0);
    expect(stripOf(undefined)).toEqual({ frames: [], more: 0 });
  });
  it('gives every update photo, oldest first, for the photo cards', () => {
    expect(framesOf(logUpdates(page)).map((f) => f.name)).toEqual([PIER, B1, B2, B3, B4]);
    expect(framesOf([])).toEqual([]);
  });
});

// Starky, 2026-12-13: "first ask what to export: the page + log, just the page, or just the log".
describe('what goes: the page, the log, or both', () => {
  const text = ['Pier day', 'The writing', '', '## Log', '',
    '### 2026-12-11 18:30 (-05:00)', 'Second pass.', `![b](../files/${ID}-3-board.jpg)`, '',
    '### 2026-12-09 09:00 (-05:00) · STKRS', 'Next phase: Shoot'].join('\n');
  const page = scrap({ kind: 'page', text, files: [PIER] });
  it('names the three parts', () => {
    expect(PARTS).toEqual(['both', 'page', 'log']);
  });
  it('keeps the writing, the photos and the log for both', () => {
    const got = sharedNote(page, 'both');
    expect([got.words, got.photos.length, got.updates.length, got.part]).toEqual(['The writing', 1, 2, 'both']);
  });
  it('leaves the log out for just the page', () => {
    const got = sharedNote(page, 'page');
    expect([got.words, got.photos.length, got.updates, got.part]).toEqual(['The writing', 1, [], 'page']);
  });
  it('leaves the writing and its photos out for just the log, keeping the title', () => {
    const got = sharedNote(page, 'log');
    expect([got.title, got.words, got.photos, got.updates.length, got.part]).toEqual(['Pier day', '', [], 2, 'log']);
  });
  it('treats an unknown part as both', () => {
    expect(sharedNote(page, 'odd').part).toBe('both');
    expect(sharedNote(page, undefined).updates).toHaveLength(2);
  });
  it('writes the log under the words for the card and the link', () => {
    expect(withLogWords(sharedNote(page))).toBe('The writing\n\n## Log\n\n### 11 Dec · 18:30\nSecond pass.\n\n### 9 Dec · 9:00\nNext phase: Shoot');
    expect(withLogWords(sharedNote(page, 'log'))).toBe('## Log\n\n### 11 Dec · 18:30\nSecond pass.\n\n### 9 Dec · 9:00\nNext phase: Shoot');
    expect(withLogWords(sharedNote(page, 'page'))).toBe('The writing');
  });
  it('skips updates with no words, and copes with nothing', () => {
    expect(withLogWords({ words: 'W', updates: [{ when: '1 Dec · 9:00', words: '', photos: ['a.jpg'] }] })).toBe('W');
    expect(withLogWords(undefined)).toBe('');
  });
  it('names just the log as a log, still a name the engine keeps', () => {
    const name = shareFileName(sharedNote(page, 'log'), 'pdf');
    expect(name).toBe('Pier day log.pdf');
    expect(isShareName(shareFileName({ title: 'x'.repeat(80), part: 'log' }, 'jpg'))).toBe(true);
    expect(shareFileName(sharedNote(page, 'page'), 'pdf')).toBe('Pier day.pdf');
  });
  it('carries the log inside the link', () => {
    const back = noteOfPayload(payloadOf(sharedNote(page, 'log')));
    expect(back.words).toContain('Next phase: Shoot');
  });
});

describe('a card that does not fit becomes a set', () => {
  it('cuts the photos into runs of four', () => {
    expect(chunksOf([1, 2, 3, 4, 5], 4)).toEqual([[1, 2, 3, 4], [5]]);
    expect(chunksOf([], 4)).toEqual([]);
    expect(chunksOf(undefined, 4)).toEqual([]);
    expect(chunksOf([1, 2], 0)).toEqual([[1], [2]]);
  });
  it('numbers the cards of a set, and keeps one card plain', () => {
    expect(cardNames({ title: 'Pier day' }, 1)).toEqual(['Pier day.jpg']);
    expect(cardNames({ title: 'Pier day' }, undefined)).toEqual(['Pier day.jpg']);
    expect(cardNames({ title: 'Pier day' }, 3)).toEqual(['Pier day 1.jpg', 'Pier day 2.jpg', 'Pier day 3.jpg']);
    expect(cardNames({ title: 'x'.repeat(80) }, 12).every(isShareName)).toBe(true);
  });
  it('lets the first card hold fewer rows than the rest', () => {
    const rows = [40, 40, 40, 40].map((height) => ({ height }));
    expect(paginate(rows, 100, 50).map((p) => p.length)).toEqual([1, 2, 1]);
  });
});

describe('logHeading', () => {
  it('names the photo cards Log, the same as the PDF and the page', () => {
    expect(logHeading(0)).toBe('Log');
    expect(logHeading(1)).toBe('Log, continued');
    expect(logHeading(4)).toBe('Log, continued');
  });
});

describe('dayWords', () => {
  it('says the day in words', () => expect(dayWords('2026-12-12')).toBe('12 December 2026'));
  it('is empty for nothing, a bad day or a month that is not one', () => {
    expect(dayWords('')).toBe('');
    expect(dayWords(undefined)).toBe('');
    expect(dayWords('2026-13-01')).toBe('');
  });
});

describe('shareFileName and isShareName', () => {
  it('makes a plain name from the first words of the title', () => {
    expect(shareFileName({ title: 'Beach shoot: the café, at 6!' }, 'pdf')).toBe('Beach shoot the cafe at 6.pdf');
    expect(shareFileName({ title: 'one two three four five six seven' }, 'jpg')).toBe('one two three four five six.jpg');
  });
  it('falls back to STKRS note', () => {
    expect(shareFileName({ title: '🎞️' }, 'jpg')).toBe('STKRS note.jpg');
    expect(shareFileName(undefined, 'pdf')).toBe('STKRS note.pdf');
  });
  it('keeps a name it could make, and turns down anything else', () => {
    expect(isShareName('Beach shoot.pdf')).toBe(true);
    expect(isShareName('STKRS note.jpg')).toBe(true);
    expect(isShareName('../secret.pdf')).toBe(false);
    expect(isShareName('.hidden.pdf')).toBe(false);
    expect(isShareName('note.exe')).toBe(false);
    expect(isShareName(42)).toBe(false);
  });
});

describe('the link', () => {
  const note = sharedNote(scrap({ shelf: 'Shoots' }));
  it('carries the note and gives it back', () => {
    expect(noteOfPayload(payloadOf(note))).toEqual({ ...note, photos: [] });
  });
  it('turns down words that are not a shared note', () => {
    expect(noteOfPayload('not json')).toBe(null);
    expect(noteOfPayload('null')).toBe(null);
    expect(noteOfPayload('{"v":2,"t":"x","w":""}')).toBe(null);
    expect(noteOfPayload('{"v":1,"t":3,"w":""}')).toBe(null);
    expect(noteOfPayload('{"v":1,"t":"x","w":4}')).toBe(null);
  });
  it('tidies an odd kind, shelf or day', () => {
    expect(noteOfPayload('{"v":1,"t":"x","w":"","k":"odd","s":5,"d":"soon"}')).toEqual({ title: 'x', words: '', kind: 'note', shelf: 'Ideas', day: '', photos: [], updates: [], part: 'both' });
  });
  it('writes bytes as base64url and reads them back', () => {
    const bytes = Uint8Array.from([0, 251, 255, 62, 63, 10]);
    const code = toBase64Url(bytes);
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
    expect([...fromBase64Url(code)]).toEqual([...bytes]);
    expect([...fromBase64Url('')]).toEqual([]);
  });
  it('writes many bytes in pieces', () => {
    const big = new Uint8Array(70_000).map((_, i) => i % 256);
    expect(fromBase64Url(toBase64Url(big)).length).toBe(70_000);
  });
  it('turns down letters that are not base64url', () => {
    expect(fromBase64Url('a+b/')).toBe(null);
    expect(fromBase64Url('abcde')).toBe(null);
    expect(fromBase64Url(7)).toBe(null);
  });
  it('points at read.html on the phone site, squeezed or plain', () => {
    const bytes = Uint8Array.from([1, 2, 3]);
    expect(linkOf(bytes, true)).toBe('https://screenersbear.github.io/stkrs/read.html#1z.AQID');
    expect(linkOf(bytes, false, 'http://x/')).toBe('http://x/read.html#1p.AQID');
  });
  it("reads the code back from a link's # part", () => {
    expect(codeOfHash('#1z.AQID')).toEqual({ squeezed: true, bytes: Uint8Array.from([1, 2, 3]) });
    expect(codeOfHash('1p.AQID').squeezed).toBe(false);
    expect(codeOfHash('#2z.AQID')).toBe(null);
    expect(codeOfHash('#1z.abcde')).toBe(null);
    expect(codeOfHash(undefined)).toBe(null);
  });
  it('fits only up to the longest link', () => {
    expect(fitsInLink('x'.repeat(MOST_LINK))).toBe(true);
    expect(fitsInLink('x'.repeat(MOST_LINK + 1))).toBe(false);
    expect(fitsInLink(null)).toBe(false);
  });
});
