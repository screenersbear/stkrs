import { describe, it, expect } from 'vitest';
import { grownPage, placeBeside } from '../../ui/logic/grow.mjs';
import { byPlace } from '../../ui/logic/order.mjs';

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

describe('grownPage', () => {
  const note = at(1, { kind: 'list', shelf: 'Shoots & looks', sortedBy: 'mother', from: 'phone', text: 'Pack\n- [ ] tape', pinned: true, became: ['video'] });
  const page = grownPage(note, [note], { date: DATE, random: () => 0 });
  it('is a page with the note’s words, shelf and who sorted it', () => {
    expect(page).toMatchObject({ kind: 'page', text: 'Pack\n- [ ] tape', shelf: 'Shoots & looks', sortedBy: 'mother', from: 'phone' });
  });
  it('remembers the note and is new itself', () => {
    expect(page.grewFrom).toBe(note.id);
    expect(page.id).toBe('20261206-150000-aaaa');
    expect(page.made).toBe(DATE.toISOString());
    expect(page.changed).toBe(DATE.toISOString());
  });
  it('starts loose and plain: not pinned, nothing it became, on the wall', () => {
    expect(page).toMatchObject({ pinned: false, became: [], becameNote: '', movedOn: '', archived: '' });
  });
  it('lands beside the note', () => expect(page.place).toBe(Date.parse(note.made)));
  it('an empty note gives an empty page', () => expect(grownPage(at(2, { text: '' }), [], { date: DATE }).text).toBe(''));
});
