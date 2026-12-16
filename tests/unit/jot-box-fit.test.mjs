// The phone composer's place on the screen and what a finger drag may scroll (Starky, 2026-12-14).
import { describe, expect, it } from 'vitest';
import { boxFit, mayDrag, roomBelow } from '../../ui/logic/jot.mjs';

describe('boxFit', () => {
  it('fills the screen when the keyboard is down', () => {
    expect(boxFit({ inner: 844, height: 844, top: 0 })).toEqual({ top: 0, height: 844, keys: false });
  });
  it('ends at the keyboard when it is up, and follows the visible part', () => {
    expect(boxFit({ inner: 844, height: 508, top: 120 })).toEqual({ top: 120, height: 508, keys: true });
  });
  it('never sits lower than the keyboard leaves room for (a late scroll value)', () => {
    expect(boxFit({ inner: 844, height: 844, top: 190 })).toEqual({ top: 0, height: 844, keys: false });
    expect(boxFit({ inner: 844, height: 508, top: 500 })).toEqual({ top: 336, height: 508, keys: true });
  });
  it('treats a small gap (a toolbar) as no keyboard', () => {
    expect(boxFit({ inner: 844, height: 790, top: 0 }).keys).toBe(false);
  });
  it('rounds to whole pixels', () => {
    expect(boxFit({ inner: 844.4, height: 507.6, top: 10.2 })).toEqual({ top: 10, height: 508, keys: true });
  });
  it('falls back to the whole screen on missing or bad numbers', () => {
    expect(boxFit({ inner: 700 })).toEqual({ top: 0, height: 700, keys: false });
    expect(boxFit({ inner: 700, height: 'x', top: -40 })).toEqual({ top: 0, height: 700, keys: false });
    expect(boxFit()).toEqual({ top: 0, height: 0, keys: false });
  });
  it('never reports a visible part taller than the screen', () => {
    expect(boxFit({ inner: 700, height: 900, top: 0 })).toEqual({ top: 0, height: 700, keys: false });
  });
  it('uses the visible height when the screen height is missing', () => {
    expect(boxFit({ height: 500, top: 20 })).toEqual({ top: 0, height: 500, keys: false });
  });
});

describe('mayDrag', () => {
  it('lets the body scroll when its words run past the box', () => {
    expect(mayDrag({ inBody: true, bodyScrolls: true })).toBe(true);
  });
  it('holds the body still when everything fits', () => {
    expect(mayDrag({ inBody: true, bodyScrolls: false })).toBe(false);
  });
  it('lets the row of picked files scroll sideways', () => {
    expect(mayDrag({ inPicked: true })).toBe(true);
  });
  it('holds everything else still: the pills, the title, the green', () => {
    expect(mayDrag({})).toBe(false);
    expect(mayDrag()).toBe(false);
    expect(mayDrag({ bodyScrolls: true })).toBe(false);
  });
});

// An open note's words reach down to its foot (Starky, 2026-12-16: cut off halfway down the phone).
describe('roomBelow', () => {
  it('gives the height under where the words start, less the foot', () => {
    expect(roomBelow({ height: 700, top: 300, foot: 28 })).toBe(372);
  });
  it('rounds to whole pixels and takes numbers given as words', () => {
    expect(roomBelow({ height: '700.6', top: 300, foot: '28' })).toBe(373);
  });
  it('has no foot unless one is given', () => {
    expect(roomBelow({ height: 500, top: 100 })).toBe(400);
  });
  it('never goes below zero when the words start past the end', () => {
    expect(roomBelow({ height: 300, top: 400, foot: 28 })).toBe(0);
  });
  it('gives 0 for bad input', () => {
    expect(roomBelow()).toBe(0);
    expect(roomBelow({ height: 'tall', top: 0 })).toBe(0);
    expect(roomBelow({ height: 500, top: NaN })).toBe(0);
    expect(roomBelow({ height: 500, top: 0, foot: Infinity })).toBe(0);
  });
});
