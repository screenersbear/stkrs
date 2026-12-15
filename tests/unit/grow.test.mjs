import { describe, it, expect } from 'vitest';
import { placeBeside } from '../../ui/logic/grow.mjs';
import { startedAs, turnToPage } from '../../ui/logic/thread.mjs';
import { byPlace } from '../../ui/logic/order.mjs';
import { entriesOf, wordsOfPage } from '../../ui/logic/page-log.mjs';

const at = (n, extra = {}) => ({ id: `20261205-10${String(n).padStart(2, '0')}00-aaaa`, made: new Date(Date.UTC(2026, 11, 5, 10, n)).toISOString(), pinned: false, place: null, movedOn: '', archived: '', ...extra });
const DATE = new Date(Date.UTC(2026, 11, 6, 15, 0, 0));
const order = (scraps) => scraps.filter((s) => !s.pinned).sort(byPlace).map((s) => s.id);

describe('placeBeside', () => {
  it('puts the page right after the note, before the next card', () => {
    const [a, b, c] = [at(3), at(2), at(1)]; // a is newest, so at the top
    const place = placeBeside([a, b, c], b);
    const page = { id: '20261206-150000-pppp', place, pinned: false, made: DATE.toISOString() };
    expect(order([a, b, c, page])).toEqual([a.id, b.id, page.id, c.id]);
  });
  it('after the last card, a step below it', () => {
    const [a, b] = [at(2), at(1)];
    const page = { id: '20261206-150000-pppp', place: placeBeside([a, b], b), pinned: false };
    expect(order([a, b, page])).toEqual([a.id, b.id, page.id]);
  });
  it('a note alone on the wall', () => {
    const a = at(1);
    expect(placeBeside([a], a)).toBe(Date.parse(a.made) - 1000);
  });
  it('a pinned note: the page goes to the top of the loose cards', () => {
    const pinned = at(1, { pinned: true });
    const [x, y] = [at(5), at(4)];
    const page = { id: '20261206-150000-pppp', place: placeBeside([pinned, x, y], pinned), pinned: false };
    expect(order([pinned, x, y, page])[0]).toBe(page.id);
    expect(placeBeside([pinned], pinned)).toBe(Date.parse(pinned.made));
  });
  it('cards off the wall do not count', () => {
    const [a, gone, b] = [at(3), at(2, { movedOn: '2026-12-06T00:00:00.000Z' }), at(1)];
    expect(placeBeside([a, gone, b], a)).toBe((Date.parse(a.made) + Date.parse(b.made)) / 2);
  });
  it('keeps a dragged order', () => {
    const [a, b, c] = [at(1, { place: 30 }), at(2, { place: 20 }), at(3, { place: 10 })];
    expect(placeBeside([a, b, c], a)).toBe(25);
  });
  it('no list at all', () => expect(placeBeside(undefined, at(1))).toBe(Date.parse(at(1).made) - 1000));
});

// Handoff 21 (Starky, 2026-12-15: "keep it in place"): Page turns the note itself into a page.
describe('turnToPage', () => {
  const note = at(1, { kind: 'list', shelf: 'Shoots & looks', sortedBy: 'mother', from: 'phone', text: 'Pack\n- [ ] tape', pinned: true, became: ['video'], place: 7, project: '20261207-090000-pppp', tint: 'rose', files: ['a.jpg'] });
  const page = turnToPage(note, { date: DATE, offset: 0 });
  it('is the same note, now a page: same id, place, shelf, pin, project, phase, colour and files', () => {
    expect(page).toMatchObject({ id: note.id, kind: 'page', place: 7, shelf: 'Shoots & looks', sortedBy: 'mother', from: 'phone', pinned: true, became: ['video'], project: '20261207-090000-pppp', tint: 'rose', files: ['a.jpg'], made: note.made });
    expect(page.changed).toBe(DATE.toISOString());
  });
  it('keeps the writing untouched, items as lines', () => expect(wordsOfPage(page.text)).toBe('Pack\n- [ ] tape'));
  it('its log starts with what it was, dated when the note was made', () => {
    expect(entriesOf(page.text)).toEqual([{ at: '2026-12-05 10:01 (+00:00)', app: true, text: 'Started as a checklist: Pack', files: [] }]);
  });
  it('a line and a points note say so', () => {
    expect(entriesOf(turnToPage(at(2, { kind: 'note', text: 'Fog at dawn' }), { date: DATE, offset: 0 }).text)[0].text).toBe('Started as a line: Fog at dawn');
    expect(entriesOf(turnToPage(at(2, { kind: 'points', text: 'Kit\n- haze' }), { date: DATE, offset: 0 }).text)[0].text).toBe('Started as points: Kit');
  });
  it('an unknown kind is a note; an empty note starts with nothing after the colon', () => {
    expect(entriesOf(turnToPage(at(2, { kind: 'odd', text: '' }), { date: DATE, offset: 0 }).text)[0].text).toBe('Started as a note:'); // the log trims the space
  });
  it('uses his title over the first line', () => {
    expect(entriesOf(turnToPage(at(2, { kind: 'note', title: 'Bus stop', text: 'actor at 5am' }), { date: DATE, offset: 0 }).text)[0].text).toBe('Started as a line: Bus stop');
  });
  it('a bad made time is dated now, in the device clock unless told', () => {
    expect(entriesOf(turnToPage(at(3, { kind: 'note', made: 'never', text: 'x' }), { date: DATE, offset: 300 }).text)[0].at).toBe('2026-12-06 10:00 (-05:00)');
    expect(entriesOf(turnToPage(at(4, { kind: 'note', text: 'y' }), { date: DATE }).text)).toHaveLength(1);
  });
  it('a page, or nothing, is left as it is', () => {
    const already = at(5, { kind: 'page', text: 'x' });
    expect(turnToPage(already, { date: DATE })).toBe(already);
    expect(turnToPage(undefined, { date: DATE })).toBeUndefined();
  });
});

describe('startedAs', () => {
  it('reads what a page started as from its log', () => {
    expect(startedAs(turnToPage(at(1, { kind: 'note', text: 'Fog' }), { date: DATE, offset: 0 }))).toBe('a line');
    expect(startedAs(turnToPage(at(1, { kind: 'list', text: '- [ ] a' }), { date: DATE, offset: 0 }))).toBe('a checklist');
  });
  it('an old grown page started as a note', () => expect(startedAs({ kind: 'page', text: 'x\n\n## Log\n\n### 2026-12-05 10:01 (+00:00) · STKRS\nStarted as a note: x\n' })).toBe('a note'));
  it('a page made as a page, a note, or nothing: empty', () => {
    expect(startedAs({ kind: 'page', text: 'just words' })).toBe('');
    expect(startedAs({ kind: 'page', text: 'x\n\n## Log\n\n### 2026-12-05 10:01 (+00:00)\nStarted as a joke: mine\n' })).toBe(''); // his own words, not the app's
    expect(startedAs({ kind: 'note', text: 'x' })).toBe('');
    expect(startedAs(null)).toBe('');
  });
});
