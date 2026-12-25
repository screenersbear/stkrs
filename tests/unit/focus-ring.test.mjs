import { describe, expect, it } from 'vitest';
import { tabTo } from '../../ui/logic/focus-ring.mjs';

describe('tabTo', () => {
  it('goes round: from the last to the first, and back', () => {
    expect(tabTo(3, 2)).toBe(0);
    expect(tabTo(3, 0, true)).toBe(2);
  });
  it('a step inside is left to the browser', () => {
    expect(tabTo(3, 0)).toBe(-1);
    expect(tabTo(3, 1)).toBe(-1);
    expect(tabTo(3, 1, true)).toBe(-1);
    expect(tabTo(3, 2, true)).toBe(-1);
  });
  it('from outside it comes in at the start, or at the end with Shift', () => {
    expect(tabTo(3, -1)).toBe(0);
    expect(tabTo(3, -1, true)).toBe(2);
  });
  it('one button keeps the focus; none leaves it alone', () => {
    expect(tabTo(1, 0)).toBe(0);
    expect(tabTo(1, 0, true)).toBe(0);
    expect(tabTo(0, -1)).toBe(-1);
    expect(tabTo(0, -1, true)).toBe(-1);
  });
});
