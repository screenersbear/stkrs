// Saves that have not landed are held and tried again (2026-12-24).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HELD_KEY, heldFrom, heldLine, holding, landed, NOT_YET, withHeld, without } from '../../ui/logic/held.mjs';
import { makeHeldSaves } from '../../ui/data/held-saves.js';

const at = (n) => `2026-12-24T10:00:0${n}.000Z`;
const note = (id, text, n = 1) => ({ id, text, changed: at(n) });

describe('the held list', () => {
  it('keeps the copy the first unsent version started from', () => {
    const one = holding({}, note('a', 'x', 1), at(0), note('a', '', 0));
    expect(one).toEqual({ a: { scrap: note('a', 'x', 1), from: at(0), base: note('a', '', 0) } });
    expect(holding(one, note('a', 'xy', 2), at(1), note('a', 'x', 1)).a).toEqual({ scrap: note('a', 'xy', 2), from: at(0), base: note('a', '', 0) });
    expect(holding({}, note('a', 'x')).a.from).toBe('');
  });
  it('lets a taken one go, and goes on from it when more was written', () => {
    const sent = note('a', 'x', 1);
    const held = { a: { scrap: sent, from: at(0) }, b: { scrap: note('b', 'q'), from: '' } };
    expect(landed(held, sent)).toEqual({ b: held.b });
    const more = holding(held, note('a', 'xy', 2));
    expect(landed(more, sent).a).toEqual({ scrap: note('a', 'xy', 2), from: at(1), base: sent });
    expect(landed({}, sent)).toEqual({});
  });
  it('shows held versions in place of the kept ones', () => {
    const kept = [note('a', 'old'), note('b', 'q')];
    expect(withHeld(kept, {})).toBe(kept);
    const mine = note('a', 'new', 2);
    expect(withHeld(kept, { a: { scrap: mine, from: '' } })).toEqual([kept[1], mine]);
    expect(without({ a: 1, b: 2 }, 'a')).toEqual({ b: 2 });
  });
  it('reads back only a real list', () => {
    const good = { a: { scrap: note('a', 'x'), from: '' } };
    expect(heldFrom(JSON.stringify(good))).toEqual(good);
    for (const bad of [null, '', 'nope', 'null', '7', JSON.stringify({ a: null, b: { from: '' }, c: { scrap: { id: 'z' }, from: '' }, d: { scrap: { id: 'd' } } })]) expect(heldFrom(bad)).toEqual({});
  });
  it('says how many wait', () => {
    expect(heldLine({})).toBe('');
    expect(heldLine({ a: 1 })).toBe('Not saved yet: 1 note. STKRS keeps trying.');
    expect(heldLine({ a: 1, b: 1 })).toBe('Not saved yet: 2 notes. STKRS keeps trying.');
  });
});

describe('sending them', () => {
  beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
  afterEach(() => vi.useRealTimers());

  it('holds a save that fails, in storage too, and tries again until it is in', async () => {
    let down = true;
    const save = vi.fn(async (s) => { if (down) throw new Error('away'); return s; });
    const onLanded = vi.fn();
    const held = makeHeldSaves({ save, onLanded });
    await expect(held.save(note('a', 'x'), at(0), note('a', '', 0))).rejects.toThrow(NOT_YET);
    expect(held.line()).toContain('1 note');
    expect(held.over([])).toEqual([note('a', 'x')]);
    expect(JSON.parse(localStorage.getItem(HELD_KEY)).a.from).toBe(at(0));
    await vi.advanceTimersByTimeAsync(3100);
    expect(onLanded).not.toHaveBeenCalled();
    down = false;
    await vi.advanceTimersByTimeAsync(3100);
    expect(onLanded).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenLastCalledWith(note('a', 'x'), at(0), note('a', '', 0));
    expect(held.line()).toBe('');
    expect(localStorage.getItem(HELD_KEY)).toBe(null);
  });
  it('sends what a reload left waiting', async () => {
    localStorage.setItem(HELD_KEY, JSON.stringify({ a: { scrap: note('a', 'x'), from: at(0) } }));
    const save = vi.fn(async (s) => s);
    const held = makeHeldSaves({ save });
    expect(held.over([note('a', 'old', 0)])).toEqual([note('a', 'x')]);
    await vi.advanceTimersByTimeAsync(3100);
    expect(save).toHaveBeenCalledWith(note('a', 'x'), at(0), undefined); // held by the version before, which kept no copy
  });
  it('sends saves of one note one at a time, each from the one before', async () => {
    const calls = [];
    const save = (s, from) => { calls.push([s.text, from]); return new Promise((done) => setTimeout(() => done(s), 100)); };
    const held = makeHeldSaves({ save });
    const first = held.save(note('a', 'x', 1), at(0));
    await vi.advanceTimersByTimeAsync(10);
    const second = held.save(note('a', 'xy', 2), at(1));
    const third = held.save(note('a', 'xyz', 3), at(2));
    await vi.advanceTimersByTimeAsync(500);
    expect(calls).toEqual([['x', at(0)], ['xyz', at(1)]]);
    expect((await first).text).toBe('x');
    expect((await second).text).toBe('xyz');
    expect((await third).text).toBe('xyz');
  });
  it('drops one that was thrown away', async () => {
    const held = makeHeldSaves({ save: async () => { throw new Error('away'); } });
    await held.save(note('a', 'x'), '').catch(() => {});
    held.drop('a');
    held.drop('a');
    expect(held.over([])).toEqual([]);
  });
});
