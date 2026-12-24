// A PAGE'S LOG (handoff item 8B, Starky, 2026-12-07). Made-up pages and files only.
import { describe, it, expect } from 'vitest';
import { LOG, stampOf, shownStamp, timeOf, splitLog, joinLog, wordsOfPage, entriesOf, withWords, addUpdate, editUpdate, dropUpdate,
  updateCount, logFiles } from '../../ui/logic/page-log.mjs';

const ID = '20261207-091200-abcd';
const PHOTO = `${ID}-2-board-v2.jpg`;
const FILE = `${ID}-3-deck-list.txt`;
const AT = new Date(Date.UTC(2026, 11, 7, 14, 12)); // 9:12 in New York (offset 300)
const PAGE = `Summoning sickness\nA table for testing decks.

${LOG}

### 2026-12-07 09:12 (-05:00)
Second pass at the board.
![board-v2.jpg](../files/${PHOTO})

### 2026-12-06 21:40 (-05:00) · STKRS
Next phase: an app change

### 2026-12-04 14:05 (-05:00)
Pablo says the turn counter matters.
[deck-list.txt](../files/${FILE})

### 2026-12-01 23:02 (-05:00) · STKRS
Started as a note: Summoning sickness
`;

describe('stampOf, shownStamp and timeOf', () => {
  it('writes the moment in the clock of the device, with its offset', () => {
    expect(stampOf(AT, 300)).toBe('2026-12-07 09:12 (-05:00)');
    expect(stampOf(AT, 0)).toBe('2026-12-07 14:12 (+00:00)');
    expect(stampOf(AT, -330)).toBe('2026-12-07 19:42 (+05:30)');
  });
  it('across midnight and the year', () => {
    expect(stampOf(new Date(Date.UTC(2027, 0, 1, 2, 5)), 300)).toBe('2026-12-31 21:05 (-05:00)');
    expect(typeof stampOf(AT)).toBe('string'); // the device's own clock when not told
  });
  it('shows "7 Dec · 9:12" as written, and nothing for a bad stamp', () => {
    expect(shownStamp('2026-12-07 09:12 (-05:00)')).toBe('7 Dec · 9:12');
    expect(shownStamp('2026-01-01 00:05 (+00:00)')).toBe('1 Jan · 0:05');
    expect(shownStamp('')).toBe('');
    expect(shownStamp(undefined)).toBe('');
    expect(shownStamp('2026-13-01 10:00')).toBe('1  · 10:00');
  });
  it('timeOf gives the moment, the same on any device', () => {
    expect(timeOf('2026-12-07 09:12 (-05:00)')).toBe(AT.getTime());
    expect(timeOf('2026-12-07 14:12 (+00:00)')).toBe(AT.getTime());
    expect(timeOf('soon')).toBeNaN();
    expect(timeOf(null)).toBeNaN();
  });
});

describe('splitLog and joinLog', () => {
  it('reads his writing and each update, newest first, with its words and files', () => {
    const { words, entries } = splitLog(PAGE);
    expect(words).toBe('Summoning sickness\nA table for testing decks.');
    expect(entries).toHaveLength(4);
    expect(entries[0]).toEqual({ at: '2026-12-07 09:12 (-05:00)', app: false, text: 'Second pass at the board.', files: [PHOTO] });
    expect(entries[1]).toEqual({ at: '2026-12-06 21:40 (-05:00)', app: true, text: 'Next phase: an app change', files: [] });
    expect(entries[2].files).toEqual([FILE]);
  });
  it('writes it back exactly', () => {
    const { words, entries } = splitLog(PAGE);
    expect(joinLog(words, entries)).toBe(PAGE);
  });
  it('a page with no log is all writing, and no updates write no heading', () => {
    expect(splitLog('Just words\n')).toEqual({ words: 'Just words\n', entries: [] });
    expect(joinLog('Just words\n\n', [])).toBe('Just words');
    expect(splitLog(undefined)).toEqual({ words: '', entries: [] });
    expect(joinLog(undefined, undefined)).toBe('');
  });
  it('lines before the first update, links to anything else, and odd headings are kept as words', () => {
    const odd = `x\n\n${LOG}\nstray\n### not a date\n### 2026-12-07 09:12 (-05:00)\n[elsewhere](../files/nope)\n![x](https://example.com/a.jpg)`;
    const { entries } = splitLog(odd);
    expect(entries).toHaveLength(1);
    expect(entries[0].text).toBe('[elsewhere](../files/nope)\n![x](https://example.com/a.jpg)');
    expect(entries[0].files).toEqual([]);
  });
  it('sorts updates newest first when written, whatever order they came in', () => {
    const text = joinLog('', [{ at: '2026-12-01 10:00 (+00:00)', app: false, text: 'old', files: [] }, { at: '2026-12-02 10:00 (+00:00)', app: false, text: 'new', files: [] }]);
    expect(text.indexOf('new')).toBeLessThan(text.indexOf('old'));
    expect(text.startsWith(LOG)).toBe(true);
    expect(joinLog('', [{ at: 'bad', app: false, text: 'a', files: [] }, { at: 'bad', app: false, text: 'b', files: [] }])).toContain('### bad\na\n\n### bad\nb');
  });
});

describe('the writing and the log apart', () => {
  it('wordsOfPage and entriesOf', () => {
    expect(wordsOfPage(PAGE)).toBe('Summoning sickness\nA table for testing decks.');
    expect(entriesOf(PAGE)).toHaveLength(4);
    expect(entriesOf('')).toEqual([]);
  });
  it('withWords changes the writing and keeps the log', () => {
    const next = withWords(PAGE, 'New writing');
    expect(wordsOfPage(next)).toBe('New writing');
    expect(entriesOf(next)).toEqual(entriesOf(PAGE));
    expect(withWords('old', 'new')).toBe('new');
  });
});

describe('addUpdate', () => {
  it('treats missing words or files as none', () => {
    expect(addUpdate('Plan', { words: null, files: null }, new Date(Date.UTC(2026, 11, 7)), 0)).toBe('Plan');
    expect(addUpdate('Plan', { words: 'x', files: null }, new Date(Date.UTC(2026, 11, 7)), 0)).toContain('### 2026-12-07 00:00 (+00:00)\nx');
  });
  it('words, dated by the app, on top', () => {
    const next = addUpdate(PAGE, { words: '  Third pass.  ' }, new Date(Date.UTC(2026, 11, 8, 15, 0)), 300);
    expect(entriesOf(next)[0]).toEqual({ at: '2026-12-08 10:00 (-05:00)', app: false, text: 'Third pass.', files: [] });
    expect(entriesOf(next)).toHaveLength(5);
  });
  it('a photo or a file alone, or a mix; a photo as an image link, a file as a link', () => {
    const next = addUpdate('Plan', { files: [PHOTO, FILE] }, AT, 300);
    expect(next).toBe(`Plan\n\n${LOG}\n\n### 2026-12-07 09:12 (-05:00)\n![board-v2.jpg](../files/${PHOTO})\n[deck-list.txt](../files/${FILE})\n`);
    expect(entriesOf(next)[0].files).toEqual([PHOTO, FILE]);
  });
  it('a line the app writes is marked', () => {
    expect(addUpdate('', { words: 'Next phase: a post', app: true }, AT, 0)).toContain('### 2026-12-07 14:12 (+00:00) · STKRS\nNext phase: a post');
  });
  it('nothing to keep, or only bad file names: the page as it was', () => {
    expect(addUpdate(PAGE, { words: '   ' }, AT)).toBe(PAGE);
    expect(addUpdate(PAGE, { files: ['../../etc/passwd'] }, AT)).toBe(PAGE);
    expect(addUpdate(undefined, {}, AT)).toBe('');
    expect(addUpdate('x', undefined, AT)).toBe('x');
  });
  it('his words can never make a heading of their own', () => {
    const next = addUpdate('', { words: `fine\n### 2026-01-01 00:00 (+00:00)\n${LOG}` }, AT, 0);
    expect(entriesOf(next)).toHaveLength(1);
    expect(entriesOf(next)[0].text).toBe('fine');
  });
});

describe('editUpdate and dropUpdate', () => {
  it('new words for an update; its date and files stay', () => {
    const next = editUpdate(PAGE, 0, 'Second pass, lands as dots.');
    expect(entriesOf(next)[0]).toEqual({ at: '2026-12-07 09:12 (-05:00)', app: false, text: 'Second pass, lands as dots.', files: [PHOTO] });
  });
  it("a line the app wrote takes his words and stays the app's (Starky, 2026-12-12)", () => {
    const next = editUpdate(PAGE, 1, 'Next phase: an app change. Shoot it Saturday.');
    expect(entriesOf(next)[1]).toEqual({ at: '2026-12-06 21:40 (-05:00)', app: true, text: 'Next phase: an app change. Shoot it Saturday.', files: [] });
    expect(next).toContain('### 2026-12-06 21:40 (-05:00) · STKRS\nNext phase: an app change. Shoot it Saturday.');
    expect(entriesOf(editUpdate(PAGE, 1, '  '))[1]).toEqual({ at: '2026-12-06 21:40 (-05:00)', app: true, text: '', files: [] });
  });
  it("never an update that isn't there", () => {
    expect(editUpdate(PAGE, 9, 'x')).toBe(PAGE);
    expect(editUpdate(PAGE, -1, 'x')).toBe(PAGE);
    expect(editUpdate(undefined, 0, 'x')).toBe('');
  });
  it('removes one update; the rest stay in order', () => {
    const next = dropUpdate(PAGE, 0);
    expect(entriesOf(next).map((e) => e.at)).toEqual(['2026-12-06 21:40 (-05:00)', '2026-12-04 14:05 (-05:00)', '2026-12-01 23:02 (-05:00)']);
    expect(dropUpdate(PAGE, 7)).toBe(PAGE);
    expect(dropUpdate(undefined, 0)).toBe('');
  });
  it('removing the last update takes the Log heading away too', () => {
    expect(dropUpdate(addUpdate('Plan', { words: 'one' }, AT, 0), 0)).toBe('Plan');
  });
});

describe('updateCount and logFiles', () => {
  it('counts every update but "Started as a note" and the "Next phase" lines that head its parts (handoff 20)', () => {
    expect(updateCount(PAGE)).toBe(2);
    expect(updateCount(addUpdate('', { words: 'Next phase: a post' }, AT, 0))).toBe(1); // his own words are an update
    expect(updateCount('Plan')).toBe(0);
    expect(updateCount(addUpdate('', { words: 'Started as a note: x' }, AT, 0))).toBe(1); // his own words are an update
  });
  it('names every file in the log', () => {
    expect(logFiles(PAGE)).toEqual([PHOTO, FILE]);
    expect(logFiles('')).toEqual([]);
    expect(logFiles(undefined)).toEqual([]);
  });
});

// 2026-12-24: a heading of his own that says "Log" made everything under it disappear.
describe('a Log heading of his own', () => {
  const kept = '## Log\n\n### 2026-12-07 09:12 (-05:00)\nSecond pass.';
  it('is his writing, with everything under it', () => {
    const page = 'Trip\n\n## Log\nDay one: rain.\n- packed';
    expect(splitLog(page)).toEqual({ words: page, entries: [] });
    expect(withWords(page, `${page}!`)).toBe(`${page}!`);
    expect(splitLog('## Log')).toEqual({ words: '## Log', entries: [] });
  });
  it('stays beside the app’s own log', () => {
    const page = `## Log\nDay one.\n\n${kept}`;
    expect(splitLog(page).words).toBe('## Log\nDay one.');
    expect(splitLog(page).entries.map((e) => e.text)).toEqual(['Second pass.']);
    expect(withWords(page, '## Log\nDay one, dry.')).toBe('## Log\nDay one, dry.\n\n## Log\n\n### 2026-12-07 09:12 (-05:00)\nSecond pass.\n');
  });
  it('keeps lines written above the first update', () => {
    const page = 'Words\n\n## Log\nA loose line.\n\n### 2026-12-07 09:12 (-05:00)\nSecond pass.';
    expect(splitLog(page).words).toContain('A loose line.');
    expect(splitLog(withWords(page, splitLog(page).words))).toEqual(splitLog(page));
  });
  it('a dated heading with no Log above it is his writing', () => {
    const page = '### 2026-12-07 09:12 (-05:00)\nNot a log.';
    expect(splitLog(page)).toEqual({ words: page, entries: [] });
  });
});
