// THE RINGS STAY (Starky, 2026-12-09: "make it when you select checklist in typing box that you cant delete the bullet
// point itself"). With Checklist on, Backspace never takes a ring away: at the start of a line with words it does
// nothing; on an empty line it takes the whole line away and goes up to the line above. Anything else that would
// leave a line without its ring (a cut, a paste) puts the ring back.
import { describe, expect, it } from 'vitest';
import { RING, backInRing, keepRings } from '../../ui/logic/jot.mjs';

describe('backInRing (Backspace with Checklist on)', () => {
  it('just after a ring on a line with words: nothing is deleted', () => {
    expect(backInRing('○ milk', 2)).toEqual({ value: '○ milk', caret: 2 });
    expect(backInRing('○ milk\n○ eggs', 9)).toEqual({ value: '○ milk\n○ eggs', caret: 9 });
  });
  it('inside the ring itself: nothing is deleted, the caret goes after it', () => {
    expect(backInRing('○ milk', 1)).toEqual({ value: '○ milk', caret: 2 });
    expect(backInRing('○ milk\n○ eggs', 7)).toEqual({ value: '○ milk\n○ eggs', caret: 9 });
  });
  it('on an empty line: the line goes and the caret ends the line above', () => {
    expect(backInRing('○ milk\n○ ', 9)).toEqual({ value: '○ milk', caret: 6 });
    expect(backInRing('○ milk\n○ \n○ eggs', 9)).toEqual({ value: '○ milk\n○ eggs', caret: 6 });
  });
  it('the first line, empty: the ring stays (Checklist off takes it away)', () => {
    expect(backInRing('○ ', 2)).toEqual({ value: '○ ', caret: 2 });
    expect(backInRing('', 0)).toEqual({ value: '○ ', caret: 2 });
  });
  it('anywhere in the words, or with words picked: an ordinary Backspace (null)', () => {
    expect(backInRing('○ milk', 4)).toBe(null);
    expect(backInRing('○ milk', 2, 4)).toBe(null);
    expect(backInRing(null, 'x')).toEqual({ value: RING, caret: 2 });
  });
});

describe('keepRings (after a cut or a paste)', () => {
  it('puts back a ring a line lost, and keeps the caret with the words', () => {
    expect(keepRings('○ milk\neggs', 11)).toEqual({ value: '○ milk\n○ eggs', caret: 13 });
    expect(keepRings('○milk', 1)).toEqual({ value: '○ milk', caret: 2 });
  });
  it('unchanged when every line has its ring', () => {
    expect(keepRings('○ milk\n○ eggs', 4)).toEqual({ value: '○ milk\n○ eggs', caret: 4 });
  });
  it('an empty box gets its ring; a caret past the end or bad stays in bounds', () => {
    expect(keepRings('', 0)).toEqual({ value: '○ ', caret: 2 });
    expect(keepRings('milk', 99)).toEqual({ value: '○ milk', caret: 6 });
    expect(keepRings(undefined, -3)).toEqual({ value: '○ ', caret: 2 });
  });
});
