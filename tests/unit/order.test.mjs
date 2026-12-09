import { describe, expect, it } from 'vitest';
import { byPlace, placeOf } from '../../ui/logic/order.mjs';

const at = (n, extra = {}) => ({ id: `id-${n}`, made: new Date(Date.UTC(2026, 11, 5, 10, n)).toISOString(), pinned: false, place: null, ...extra });
const T = (n) => Date.UTC(2026, 11, 5, 10, n);

describe('a card\'s place', () => {
  it('his place when he moved it, otherwise the moment it was made', () => {
    expect(placeOf(at(3, { place: 7.5 }))).toBe(7.5);
    expect(placeOf(at(3, { place: 0 }))).toBe(0);
    expect(placeOf(at(3))).toBe(T(3));
  });
  it('no date or bad input is the bottom', () => {
    expect(placeOf({ made: 'nope' })).toBe(0);
    expect(placeOf(undefined)).toBe(0);
    expect(placeOf({ place: 'x', made: '2026-12-05T10:03:00.000Z' })).toBe(T(3));
  });
  it('pinned first, then highest place, then the id', () => {
    const list = [at(1), at(2, { pinned: true }), at(3), at(4, { place: T(0) }), { ...at(5), id: 'a', made: at(3).made }];
    expect(list.sort(byPlace).map((s) => s.id)).toEqual(['id-2', 'a', 'id-3', 'id-1', 'id-4']);
    expect([at(1, { id: 'b' }), at(1, { id: 'a' }), at(1, { id: 'a' })].sort(byPlace).map((s) => s.id)).toEqual(['a', 'a', 'b']);
    expect(byPlace(at(1, { id: 'a' }), at(1, { id: 'a' }))).toBe(0);
    expect(byPlace(at(1, { id: 'b' }), at(1, { id: 'a' }))).toBe(1);
    expect(byPlace(at(1, { id: 'a' }), at(1, { id: 'b' }))).toBe(-1);
  });
});
