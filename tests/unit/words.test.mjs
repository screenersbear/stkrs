import { describe, expect, it } from 'vitest';
import { asChecklist, itemsOf, jotAsList, kindOf, splitItems, shownTitle, tally, titleOf, toggleItem } from '../../ui/logic/words.mjs';
import { restOf } from '../../ui/logic/review.mjs';

describe('titleOf', () => {
  it('takes the first line with words, without marks', () => {
    expect(titleOf('\n\n## Big idea\nmore')).toBe('Big idea');
    expect(titleOf('- [ ] milk\n- eggs')).toBe('milk');
    expect(titleOf('* bullet')).toBe('bullet');
  });
  it('is empty for no words', () => {
    expect(titleOf('')).toBe('');
    expect(titleOf(null)).toBe('');
    expect(titleOf('   \n ')).toBe('');
  });
  it('shortens long lines', () => {
    const t = titleOf('a'.repeat(100), 10);
    expect(t).toHaveLength(10);
    expect(t.endsWith('…')).toBe(true);
    expect(titleOf('a'.repeat(80))).toHaveLength(80);
  });
});

describe('restOf', () => {
  it('shows no markdown marks: rings for things to tick, dots for bullets, plain headings and words', () => {
    expect(restOf('t\n- [ ] milk\n- [x] eggs\n* bread\n## Later\na **bold** and *soft* word')).toBe('○ milk\n● eggs\n• bread\nLater\na bold and soft word');
    expect(restOf('t\n**a** 2 * 3 * 4\n#tag  ')).toBe('a 2 * 3 * 4\ntag');
  });
  it('stops after so many lines and says there is more', () => {
    const text = ['t', 1, 2, 3, 4, 5, 6, 7, 8].join('\n');
    expect(restOf(text)).toBe('1\n2\n3\n4\n5\n6\n7\n8');
    expect(restOf(`${text}\n9`)).toBe('1\n2\n3\n4\n5\n6\n7\n8\n…');
    expect(restOf('t\na\nb', 220, 1)).toBe('a\n…');
  });
  it('joins the lines after the title', () => {
    expect(restOf('Title\none\n\ntwo   three')).toBe('one\ntwo three');
    expect(restOf('only')).toBe('');
    expect(restOf(undefined)).toBe('');
  });
  it('shortens', () => {
    expect(restOf(`t\n${'b'.repeat(300)}`, 20)).toHaveLength(20);
    expect(restOf(`t\n${'b'.repeat(220)}`)).toHaveLength(220);
  });
});

describe('items', () => {
  const list = 'Groceries\n- [ ] milk\n- [x] eggs\n* [X] bread\nnot an item';
  it('finds checkboxes with their lines', () => {
    expect(itemsOf(list)).toEqual([{ index: 1, done: false, text: 'milk' }, { index: 2, done: true, text: 'eggs' }, { index: 3, done: true, text: 'bread' }]);
    expect(itemsOf('')).toEqual([]);
    expect(itemsOf(null)).toEqual([]);
  });
  it('ticks and unticks one line only', () => {
    expect(toggleItem(list, 1)).toBe('Groceries\n- [x] milk\n- [x] eggs\n* [X] bread\nnot an item');
    expect(toggleItem(list, 2)).toContain('- [ ] eggs');
    expect(toggleItem(list, 3)).toContain('* [ ] bread');
    expect(toggleItem(list, 4)).toBe(list);
    expect(toggleItem(list, 99)).toBe(list);
    expect(toggleItem(null, 0)).toBe('');
  });
  it('counts done', () => {
    expect(tally(list)).toBe('2 of 3');
    expect(tally('no list')).toBe('');
  });
  it('turns bullets into checkboxes', () => {
    expect(asChecklist('- milk\n  * eggs\n- [x] done\ntext')).toBe('- [ ] milk\n  - [ ] eggs\n- [x] done\ntext');
    expect(asChecklist(null)).toBe('');
  });
});

describe('jotAsList', () => {
  it('the first line is the title, every other line one thing to do', () => {
    expect(jotAsList('Gear for Friday\nfog machine\ngaffer tape')).toBe('Gear for Friday\n- [ ] fog machine\n- [ ] gaffer tape');
  });
  it('one line alone is the first item', () => {
    expect(jotAsList('call the lab')).toBe('- [ ] call the lab');
    expect(jotAsList('  - [x] done already  ')).toBe('- [x] done already');
  });
  it('empty, blank or bad input gives nothing', () => {
    expect(jotAsList('')).toBe('');
    expect(jotAsList('\n  \n- [ ] \n')).toBe('');
    expect(jotAsList(null)).toBe('');
    expect(jotAsList(undefined)).toBe('');
  });
  it('marks he typed are not doubled, ticks stay, blank lines go', () => {
    expect(jotAsList('# Shot list\r\n\n- wide\n* close\n- [X] insert\n\n')).toBe('# Shot list\n- [ ] wide\n- [ ] close\n- [x] insert');
    expect(jotAsList('- [ ] Title item\nnext')).toBe('Title item\n- [ ] next');
    expect(jotAsList('Kit\n- [ ]  boxed already ')).toBe('Kit\n- [ ] boxed already');
    expect(jotAsList('Kit\n-  wide  \nclose  ')).toBe('Kit\n- [ ] wide\n- [ ] close');
  });
  it('keeps a long list whole', () => {
    const many = Array.from({ length: 200 }, (_, i) => `thing ${i}`).join('\n');
    const out = jotAsList(many).split('\n');
    expect(out).toHaveLength(200);
    expect(out[0]).toBe('thing 0');
    expect(out[199]).toBe('- [ ] thing 199');
  });
});

describe('kindOf', () => {
  it('a scrap made a list stays a list while it has a checkbox', () => {
    expect(kindOf('Title\n- [ ] one', 'list')).toBe('list');
    expect(kindOf('- [x] one', 'list')).toBe('list');
    expect(kindOf('Title\n- [ ] one')).toBe('note');
    expect(kindOf('no boxes left', 'list')).toBe('note');
    expect(kindOf('', 'list')).toBe('note');
  });
  it('a few words are a note', () => {
    expect(kindOf('one line')).toBe('note');
    expect(kindOf('')).toBe('note');
    expect(kindOf(null)).toBe('note');
  });
  it('checkboxes are a checklist; bare bullets are points (handoff 2026-12-02)', () => {
    expect(kindOf('- [ ] a\n- [x] b')).toBe('list');
    expect(kindOf('- a\n- b\n- c')).toBe('points');
    expect(kindOf('Title\n- [ ] a\n- [ ] b')).toBe('list');
    expect(kindOf('Call with Nadia\n- usage 1 year\n- 3 looks')).toBe('points');
  });
  it('points stay points while a bullet is left, and boxes never count as points', () => {
    expect(kindOf('Title\n- one', 'points')).toBe('points');
    expect(kindOf('no bullets now', 'points')).toBe('note');
    expect(kindOf('- [ ] a\n- [ ] b\n- c', 'points')).toBe('points');
    expect(kindOf('- [ ] a\n- b\n- c')).toBe('points');
    expect(kindOf('- [ ] a\n- [ ] b\n- c')).toBe('list');
  });
  it('one bullet, or too few, stays a note', () => {
    expect(kindOf('- one bullet')).toBe('note');
    expect(kindOf('a\nb\nc\n- d\n- e')).toBe('note');
    expect(kindOf('a\nb\nc\n- [ ] d\n- [ ] e')).toBe('note');
  });
  it('long words are a page', () => {
    expect(kindOf(Array.from({ length: 13 }, (_, i) => `line ${i}`).join('\n'))).toBe('page');
    expect(kindOf('x'.repeat(901))).toBe('page');
    expect(kindOf(Array.from({ length: 12 }, (_, i) => `line ${i}`).join('\n'))).toBe('note');
  });
  it('a page stays a page', () => {
    expect(kindOf('short', 'page')).toBe('page');
    expect(kindOf('short', 'list')).toBe('note');
  });
});

describe('words, at the edges', () => {
  it('titles: headings, exact length, trailing spaces before the dots', async () => {
    const { titleOf, itemsOf, kindOf, asChecklist, toggleItem } = await import('../../ui/logic/words.mjs');
    expect(titleOf('## Big')).toBe('Big');
    expect(titleOf('#tag line')).toBe('tag line');
    expect(titleOf('a # b')).toBe('a # b');
    expect(titleOf('abcde', 5)).toBe('abcde');
    expect(titleOf('abc defg', 5)).toBe('abc…');
    expect(titleOf('   \n  real')).toBe('real');
    expect(restOf('t\n\n  one \n\n two  three', 50)).toBe('one\ntwo three');
    expect(restOf('t\nabcde', 5)).toBe('abcde');
    expect(restOf('t\nabc defg', 5)).toBe('abc…');
    expect(itemsOf('- [ ]   spaced  \n  * [X] Upper\n-[ ] no space\n- [ ]tight')).toEqual([
      { index: 0, done: false, text: 'spaced' }, { index: 1, done: true, text: 'Upper' }, { index: 3, done: false, text: 'tight' }]);
    expect(itemsOf('x - [ ] inside')).toEqual([]);
    expect(itemsOf('- [ ] a trailing\nmore')).toHaveLength(1);
    expect(kindOf('')).toBe('note');
    expect(kindOf('  \n ')).toBe('note');
    expect(kindOf('- [ ] a\n- [ ] b\n- [ ] c\nd\ne')).toBe('list'); // exactly 60%
    expect(kindOf('- [ ] a\n- [ ] b\nc\nd')).toBe('note'); // 50%
    expect(kindOf('- a\n- b')).toBe('points');
    expect(kindOf('- a\n- b\nc\nd')).toBe('note'); // 50%
    expect(kindOf('- a\n- b\n- c\nd\ne')).toBe('points'); // exactly 60%
    expect(kindOf('- a')).toBe('note');
    expect(kindOf('x'.repeat(900))).toBe('note');
    expect(kindOf('x'.repeat(901))).toBe('page');
    expect(kindOf(Array.from({ length: 12 }, (_, i) => `line ${i}`).join('\n'))).toBe('note');
    expect(kindOf(Array.from({ length: 13 }, (_, i) => `line ${i}`).join('\n'))).toBe('page');
    expect(asChecklist('  - a\n* b\n-c\nplain')).toBe('  - [ ] a\n- [ ] b\n-c\nplain');
    expect(asChecklist('- [x] done\n-  two spaces')).toBe('- [x] done\n- [ ] two spaces');
    expect(toggleItem('a\n- [ ] b', 1)).toBe('a\n- [x] b');
    expect(toggleItem('a\n- [ ] b', 0)).toBe('a\n- [ ] b');
    expect(toggleItem('a', 5)).toBe('a');
  });
});

describe('a new scrap, at the edges', () => {
  it('line endings, leading blank lines, trailing space', async () => {
    const { newScrap, newId } = await import('../../ui/logic/ids.mjs');
    const d = new Date('2026-12-02T15:00:00Z');
    expect(newScrap('\n\n  a\r\nb\rc  \n', { date: d, random: () => 0 }).text).toBe('  a\nb\nc');
    const s = newScrap('x', { date: d, random: () => 0 });
    expect(s).toMatchObject({ pinned: false, movedOn: '', became: [], becameNote: '', from: 'mac', sortedBy: 'app' });
    expect(newId(d, () => 0.5).slice(-4)).toMatch(/^[a-z0-9]{4}$/);
    expect(newId(d, () => 0.5)).not.toBe(newId(d, () => 0.1));
  });
});

describe('points and changing kind', () => {
  it('pointsOf: plain bullets only, never a checkbox or an empty bullet', async () => {
    const { pointsOf } = await import('../../ui/logic/words.mjs');
    expect(pointsOf('Title\n- one\n  * two')).toEqual([{ index: 1, text: 'one' }, { index: 2, text: 'two' }]);
    expect(pointsOf('- [ ] box\n- [x] done')).toEqual([]);
    expect(pointsOf('-   \n-nospace\nplain')).toEqual([]);
    expect(pointsOf('')).toEqual([]);
    expect(pointsOf(null)).toEqual([]);
  });
  it('asPoints: boxes become plain bullets, ticked or not; other lines stay', async () => {
    const { asPoints } = await import('../../ui/logic/words.mjs');
    expect(asPoints('Shot list\n- [ ] wide\n  * [X] close\n- already')).toBe('Shot list\n- wide\n  - close\n- already');
    expect(asPoints('- [ ]tight')).toBe('- tight');
    expect(asPoints('')).toBe('');
    expect(asPoints(undefined)).toBe('');
  });
  it('wordsForKind: points and a checklist swap marks, the words stay', async () => {
    const { wordsForKind } = await import('../../ui/logic/words.mjs');
    expect(wordsForKind('Looks\n- red\n- blue', 'list')).toBe('Looks\n- [ ] red\n- [ ] blue');
    expect(wordsForKind('Looks\n- [x] red\n- [ ] blue', 'points')).toBe('Looks\n- red\n- blue');
    expect(wordsForKind('Looks\n- red', 'points')).toBe('Looks\n- red');
  });
  it('wordsForKind: words with no marks keep the title and make each other line one', async () => {
    const { wordsForKind } = await import('../../ui/logic/words.mjs');
    expect(wordsForKind('Errands\nmilk\neggs', 'list')).toBe('Errands\n- [ ] milk\n- [ ] eggs');
    expect(wordsForKind('Ideas\nfog\nneon', 'points')).toBe('Ideas\n- fog\n- neon');
    expect(wordsForKind('one', 'list')).toBe('- [ ] one');
    expect(wordsForKind('', 'points')).toBe('');
  });
  it('wordsForKind: a line or a page keeps the words exactly', async () => {
    const { wordsForKind } = await import('../../ui/logic/words.mjs');
    expect(wordsForKind('- [ ] a\n- b', 'note')).toBe('- [ ] a\n- b');
    expect(wordsForKind('long words', 'page')).toBe('long words');
    expect(wordsForKind(null, 'note')).toBe('');
    expect(wordsForKind('x', 'poster')).toBe('x');
  });
});

describe('splitItems: what is left and what is done', () => {
  it('keeps each group in the order he wrote it', () => {
    const { todo, done } = splitItems('Shop\n- [x] milk\n- [ ] eggs\n- [X] bread\n- [ ] tea');
    expect(todo.map((i) => i.text)).toEqual(['eggs', 'tea']);
    expect(done.map((i) => i.text)).toEqual(['milk', 'bread']);
    expect(done.map((i) => i.index)).toEqual([1, 3]);
  });
  it('all done, none done, one item', () => {
    expect(splitItems('- [x] a\n- [x] b').todo).toEqual([]);
    expect(splitItems('- [ ] a\n- [ ] b').done).toEqual([]);
    expect(splitItems('- [x] only')).toEqual({ todo: [], done: [{ index: 0, done: true, text: 'only' }] });
  });
  it('no items, empty or bad input: two empty groups', () => {
    expect(splitItems('just words\n- a bullet')).toEqual({ todo: [], done: [] });
    expect(splitItems('')).toEqual({ todo: [], done: [] });
    expect(splitItems(null)).toEqual({ todo: [], done: [] });
    expect(splitItems(undefined)).toEqual({ todo: [], done: [] });
  });
  it('a long list splits whole', () => {
    const text = Array.from({ length: 500 }, (_, i) => `- [${i % 2 ? 'x' : ' '}] ${i}`).join('\n');
    const { todo, done } = splitItems(text);
    expect(todo).toHaveLength(250);
    expect(done).toHaveLength(250);
  });
});

describe('shownTitle: the title a card or a note shows', () => {
  it('a checklist that starts with a thing to tick is called Checklist', () => {
    expect(shownTitle({ kind: 'list', text: '- [ ] milk\n- [x] eggs' })).toBe('Checklist');
    expect(shownTitle({ kind: 'list', text: '\n  - [x] done\n' })).toBe('Checklist');
    expect(shownTitle({ kind: 'list', text: '   \n\t\n- [ ] after blank lines' })).toBe('Checklist');
    expect(shownTitle({ kind: 'list', text: '  \nKit\n- [ ] a' })).toBe('Kit');
  });
  it('a checklist with a title line, or any other kind, shows its first words', () => {
    expect(shownTitle({ kind: 'list', text: 'Kit\n- [ ] haze' })).toBe('Kit');
    expect(shownTitle({ kind: 'points', text: '- red\n- blue' })).toBe('red');
    expect(shownTitle({ kind: 'note', text: '- [ ] looks like a box' })).toBe('looks like a box');
  });
  it('empty, missing or bad input gives nothing', () => {
    expect(shownTitle({ kind: 'list', text: '' })).toBe('');
    expect(shownTitle({ kind: 'list' })).toBe('');
    expect(shownTitle(null)).toBe('');
    expect(shownTitle(undefined)).toBe('');
  });
});
