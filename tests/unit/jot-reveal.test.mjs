import { describe, expect, it } from 'vitest';

import { revealBy } from '../../ui/logic/jot.mjs';

// The line being typed stays in sight inside the open note, so iPhone never has to slide the screen to show it
// (Starky, 2026-12-20: an empty band hid the line, and a new bullet at the foot made the page jump up and down).
describe('revealBy', () => {
  it('scrolls down by what the line hangs past the foot, plus the margin', () => {
    expect(revealBy({ top: 380, bottom: 410, boxTop: 60, boxBottom: 400, margin: 12 })).toBe(22);
  });
  it('scrolls up when the line sits above the top', () => {
    expect(revealBy({ top: 40, bottom: 70, boxTop: 60, boxBottom: 400, margin: 12 })).toBe(-32);
  });
  it('leaves a line that is already in sight alone', () => {
    expect(revealBy({ top: 200, bottom: 230, boxTop: 60, boxBottom: 400, margin: 12 })).toBe(0);
  });
  it('counts a line that just touches the margin as in sight', () => {
    expect(revealBy({ top: 72, bottom: 388, boxTop: 60, boxBottom: 400, margin: 12 })).toBe(0);
  });
  it('has no margin unless one is given', () => {
    expect(revealBy({ top: 390, bottom: 405, boxTop: 0, boxBottom: 400 })).toBe(5);
  });
  it('rounds to whole pixels', () => {
    expect(revealBy({ top: 390, bottom: 400.6, boxTop: 0, boxBottom: 400 })).toBe(1);
  });
  it('gives 0 for a line with no size (nothing to show yet)', () => {
    expect(revealBy({ top: 0, bottom: 0, boxTop: 60, boxBottom: 400, margin: 12 })).toBe(0);
  });
  it('gives 0 when the box has no room', () => {
    expect(revealBy({ top: 500, bottom: 530, boxTop: 400, boxBottom: 400 })).toBe(0);
  });
  it('gives 0 for bad or missing input', () => {
    expect(revealBy()).toBe(0);
    expect(revealBy({ top: 'x', bottom: 10, boxTop: 0, boxBottom: 100 })).toBe(0);
    expect(revealBy({ top: 10, bottom: 20, boxTop: 0, boxBottom: NaN })).toBe(0);
  });
});
