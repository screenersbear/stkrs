import { describe, expect, it } from 'vitest';
import { STEP, byPlace, placeOf, placesAfterMove, shifted } from '../../ui/logic/order.mjs';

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

describe('moving one place with the keys', () => {
  it('up and down', () => {
    expect(shifted(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']);
    expect(shifted(['a', 'b', 'c'], 'b', 1)).toEqual(['a', 'c', 'b']);
    expect(shifted(['a', 'b', 'c'], 'a', 2)).toEqual(['b', 'c', 'a']);
  });
  it('stops at the ends', () => {
    expect(shifted(['a', 'b'], 'a', -1)).toEqual(['a', 'b']);
    expect(shifted(['a', 'b'], 'b', 5)).toEqual(['a', 'b']);
    expect(shifted(['a'], 'a', 1)).toEqual(['a']);
  });
  it('an unknown card, no list or a bad step changes nothing', () => {
    expect(shifted(['a', 'b'], 'z', 1)).toEqual(['a', 'b']);
    expect(shifted(undefined, 'a', 1)).toEqual([]);
    expect(shifted(['a', 'b'], 'a', 'x')).toEqual(['a', 'b']);
    expect(shifted(['a', 'b', 'c'], 'c', -1.7)).toEqual(['a', 'c', 'b']);
  });
});

describe('the new place after a move', () => {
  it('between two cards: halfway, and only that card changes', () => {
    expect(placesAfterMove([at(5), at(1), at(3)], 'id-1')).toEqual([{ id: 'id-1', place: (T(5) + T(3)) / 2 }]);
  });
  it('to the top or the bottom: a step past the end card', () => {
    expect(placesAfterMove([at(1), at(5), at(3)], 'id-1')).toEqual([{ id: 'id-1', place: T(5) + STEP }]);
    expect(placesAfterMove([at(5), at(3), at(9)], 'id-9')).toEqual([{ id: 'id-9', place: T(3) - STEP }]);
  });
  it('already where it would go: nothing to save', () => {
    expect(placesAfterMove([at(5), at(4, { place: (T(5) + T(3)) / 2 }), at(3)], 'id-4')).toEqual([]);
  });
  it('neighbours that share a place: the whole group spaced out from the top, only the ones that change', () => {
    const list = [at(5), at(1, { place: T(5) }), at(2, { place: T(5) })];
    expect(placesAfterMove(list, 'id-1')).toEqual([{ id: 'id-1', place: T(5) - STEP }, { id: 'id-2', place: T(5) - 2 * STEP }]);
  });
  it('two cards swap: the moved one goes a step past the other', () => {
    expect(placesAfterMove([at(1), at(5)], 'id-1')).toEqual([{ id: 'id-1', place: T(5) + STEP }]);
    expect(placesAfterMove([at(5), at(1)], 'id-5')).toEqual([{ id: 'id-5', place: T(1) + STEP }]);
  });
  it('nothing to move: one card, an unknown id, no list', () => {
    expect(placesAfterMove([at(1)], 'id-1')).toEqual([]);
    expect(placesAfterMove([at(1), at(2)], 'nope')).toEqual([]);
    expect(placesAfterMove(undefined, 'id-1')).toEqual([]);
  });
  it('with a shelf filter on, only the cards shown decide; the others keep their places', () => {
    const shown = [at(9), at(1), at(5)];
    const out = placesAfterMove(shown, 'id-1');
    expect(out).toEqual([{ id: 'id-1', place: (T(9) + T(5)) / 2 }]);
  });
});
