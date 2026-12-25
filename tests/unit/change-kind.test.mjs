// Changing a note's kind by hand: every line shows in every kind, and nothing of his is lost (2026-12-24).
import { describe, expect, it } from 'vitest';
import { asKind, staysPage, wordsForKind } from '../../ui/logic/change-kind.mjs';
import { addUpdate } from '../../ui/logic/page-log.mjs';
import { edited } from '../../ui/logic/ids.mjs';
import { kindsHtml } from '../../ui/logic/scrap-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { itemsOf, kindOf, pointsOf } from '../../ui/logic/words.mjs';

const NOW = '2026-12-24T12:00:00.000Z';
const DATE = new Date(NOW);
const note = (more) => tidy({ id: '20261224-090000-aaaa', made: '2026-12-24T09:00:00.000Z', shelf: 'Ideas', sortedBy: 'you', ...more });

describe('wordsForKind', () => {
  it('points and a checklist swap marks, the words stay', () => {
    expect(wordsForKind('Looks\n- red\n- blue', 'list')).toBe('Looks\n- [ ] red\n- [ ] blue');
    expect(wordsForKind('Looks\n- [x] red\n- [ ] blue', 'points')).toBe('Looks\n- red\n- blue');
    expect(wordsForKind('Looks\n- red', 'points')).toBe('Looks\n- red');
  });
  it('words with no marks keep the title and make each other line one', () => {
    expect(wordsForKind('Errands\nmilk\neggs', 'list')).toBe('Errands\n- [ ] milk\n- [ ] eggs');
    expect(wordsForKind('Ideas\nfog\nneon', 'points')).toBe('Ideas\n- fog\n- neon');
    expect(wordsForKind('one', 'list')).toBe('- [ ] one');
    expect(wordsForKind('', 'points')).toBe('');
  });
  it('with a title of its own, the first line is one too', () => {
    expect(wordsForKind('fog machine\ngels\n\nclamps', 'list', true)).toBe('- [ ] fog machine\n- [ ] gels\n- [ ] clamps');
    expect(wordsForKind('\none', 'list', true)).toBe('- [ ] one');
    expect(wordsForKind('fog machine\n\ngels', 'points', true)).toBe('- fog machine\n\n- gels');
  });
  it('a checklist hides no line: plain ones among the marked become items', () => {
    expect(wordsForKind('Kit\n- haze\ntape\n\n- [x] gels\n  the blue ones', 'list')).toBe('Kit\n- [ ] haze\n- [ ] tape\n- [x] gels\n  the blue ones');
    expect(wordsForKind('tape\n- haze', 'list', true)).toBe('- [ ] tape\n- [ ] haze');
    expect(wordsForKind('Kit\n  for Friday\n- haze', 'list')).toBe('Kit\n- [ ] for Friday\n- [ ] haze');
  });
  it('a line has no marks; a page, or anything else, keeps the words exactly', () => {
    expect(wordsForKind('Kit\n- [ ] a\n\n- b\n  - [x] c', 'note')).toBe('Kit\na\n\nb\n  c');
    expect(wordsForKind('- [ ] long words', 'page')).toBe('- [ ] long words');
    expect(wordsForKind(null, 'note')).toBe('');
    expect(wordsForKind('- x', 'poster')).toBe('- x');
  });
});

describe('asKind', () => {
  it('says he picked it, and typing on does not turn it back', () => {
    const line = asKind(note({ kind: 'list', text: '- [ ] a\n- [x] b' }), 'note', NOW);
    expect(line).toMatchObject({ kind: 'note', kindBy: 'you', text: 'a\nb', changed: NOW });
    expect(edited(line, '- a\n- b\n- c', DATE).kind).toBe('note');
    expect(edited({ ...line, kindBy: '' }, '- a\n- b\n- c', DATE).kind).toBe('points');
    expect(edited({ ...line, kind: 'list' }, 'no items left', DATE).kind).toBe('note');
  });
  it('the same kind: nothing changes', () => { const one = note({ text: 'a' }); expect(asKind(one, 'note', NOW)).toBe(one); });
  it('a page with only its "Started as" line leaves it behind; one with a log stays a page', () => {
    const page = note({ kind: 'page', title: 'T', text: addUpdate('a\nb', { words: 'Started as a line: a', app: true }, DATE, 0) });
    expect(staysPage(page)).toBe(false);
    expect(asKind(page, 'list', NOW).text).toBe('- [ ] a\n- [ ] b');
    const logged = { ...page, text: addUpdate(page.text, { words: 'booked' }, DATE, 0) };
    expect(asKind(logged, 'note', NOW)).toBe(logged);
    expect(kindsHtml(logged)).toContain('It has a log, so it stays one');
    expect(kindsHtml(logged)).not.toContain('data-kind');
    expect(kindsHtml(page)).toContain('data-kind="list"');
    expect(staysPage(note({ text: logged.text }))).toBe(false);
    expect(staysPage(undefined)).toBe(false);
  });
});

it('a "•" from another app is a bullet', () => {
  expect(kindOf('• fog\n• neon')).toBe('points');
  expect(pointsOf('• fog').map((p) => p.text)).toEqual(['fog']);
  expect(itemsOf(wordsForKind('• fog\n• neon', 'list')).map((i) => i.text)).toEqual(['fog', 'neon']);
});
