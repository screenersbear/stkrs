import { describe, it, expect } from 'vitest';
import { lookFor, TABLET_SIDE } from '../../ui/logic/screen-look.mjs';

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
