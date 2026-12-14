// The phone composer's place on the screen and what a finger drag may scroll (Starky, 2026-12-14).
import { describe, expect, it } from 'vitest';
import { boxFit, mayDrag } from '../../ui/logic/jot.mjs';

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
