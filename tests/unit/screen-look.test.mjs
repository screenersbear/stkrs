import { describe, it, expect } from 'vitest';
import { lookFor, lookExtras, touchesOf, TABLET_SIDE } from '../../ui/logic/screen-look.mjs';

describe('lookFor', () => {
  it('gives the Mac app the Mac look at any size', () => {
    expect(lookFor('mac', 1440, 900)).toBe('mac');
    expect(lookFor('app', 300, 300)).toBe('mac');
  });
  it('keeps the phone look on a phone, either way up', () => {
    expect(lookFor('phone', 390, 844, 5)).toBe('phone');
    expect(lookFor('phone', 844, 390, 5)).toBe('phone');
  });
  it('gives an iPad the Mac look, portrait and landscape', () => {
    expect(lookFor('phone', 810, 1080, 5)).toBe('mac');
    expect(lookFor('phone', 1080, 810, 5)).toBe('mac');
    expect(lookFor('phone', 744, 1133, 5)).toBe('mac');
    expect(lookFor('phone', 1366, 1024, 5)).toBe('mac');
  });
  it('turns at the tablet side exactly', () => {
    expect(lookFor('phone', TABLET_SIDE, 2000, 5)).toBe('mac');
    expect(lookFor('phone', TABLET_SIDE - 1, 2000, 5)).toBe('phone');
    expect(lookFor('phone', 2000, TABLET_SIDE - 1, 5)).toBe('phone');
  });
  it('keeps the phone look on a big screen with no touch (a computer browser)', () => {
    expect(lookFor('phone', 1440, 900, 0)).toBe('phone');
    expect(lookFor('phone', 1440, 900)).toBe('phone');
    expect(lookFor('phone', 1440, 900, 'many')).toBe('phone');
    expect(lookFor('phone', 1440, 900, 1)).toBe('mac');
  });
  it('falls back to the phone look on bad sizes', () => {
    expect(lookFor('phone', undefined, 1000, 5)).toBe('phone');
    expect(lookFor('phone', 'wide', 'tall', 5)).toBe('phone');
    expect(lookFor('phone', 0, 0, 5)).toBe('phone');
    expect(lookFor('phone', -800, 1000, 5)).toBe('phone');
  });
});

// iOS 12 (his iPad mini 3) has no navigator.maxTouchPoints (Safari 13 added it): the iPad read as a computer and got
// the phone look stretched wide. Where the count is missing, a screen that takes touches still counts as touch.
describe('touchesOf', () => {
  it('reads the count where the browser gives one', () => {
    expect(touchesOf({ maxTouchPoints: 5 }, {})).toBe(5);
    expect(touchesOf({ maxTouchPoints: 0 }, { ontouchstart: null })).toBe(0);
  });
  it('counts one touch on an old Safari that only has touch events', () => {
    expect(touchesOf({}, { ontouchstart: null })).toBe(1);
    expect(touchesOf({ maxTouchPoints: undefined }, { ontouchstart: undefined })).toBe(1);
  });
  it('counts none with no count and no touch events', () => {
    expect(touchesOf({}, {})).toBe(0);
    expect(touchesOf({ maxTouchPoints: 'many' }, {})).toBe(0);
  });
  it('counts none for nothing', () => {
    expect(touchesOf(undefined, undefined)).toBe(0);
    expect(touchesOf(null, null)).toBe(0);
  });
  it('gives the old iPad mini the Mac look', () => {
    expect(lookFor('phone', 768, 1024, touchesOf({}, { ontouchstart: null }))).toBe('mac');
  });
});

describe('lookExtras', () => {
  it('makes the phone site with the Mac look a full-screen tablet', () => {
    expect(lookExtras('phone', 'mac')).toEqual(['full', 'tablet']);
  });
  it('never makes the Mac app or its demo a tablet', () => {
    expect(lookExtras('mac', 'mac')).toEqual([]);
    expect(lookExtras('demo', 'mac')).toEqual([]);
  });
  it('adds nothing to the phone look', () => {
    expect(lookExtras('phone', 'phone')).toEqual([]);
  });
  it('adds nothing for missing or odd input', () => {
    expect(lookExtras(undefined, undefined)).toEqual([]);
    expect(lookExtras('', 'mac')).toEqual([]);
    expect(lookExtras('phone', 'tablet')).toEqual([]);
  });
});

describe('fromOf', () => {
  it('marks a new note from the phone, the PC or the Mac', async () => {
    const { fromOf } = await import('../../ui/logic/screen-look.mjs');
    expect(fromOf('phone', 'pc')).toBe('phone');
    expect(fromOf('mac', 'pc')).toBe('pc');
    expect(fromOf('mac', 'mac')).toBe('mac');
    expect(fromOf('mac', undefined)).toBe('mac');
    expect(fromOf(undefined, 'PC')).toBe('mac');
  });
});
