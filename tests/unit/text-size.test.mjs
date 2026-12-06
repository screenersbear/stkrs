import { describe, expect, it } from 'vitest';
import { BIGGEST, SMALLEST, defaultSize, sizeOf, textSizeHtml } from '../../ui/logic/text-size.mjs';

describe('text size', () => {
  it('the Mac reads at the standard size, the phone 2px bigger', () => {
    expect(defaultSize('mac')).toBe(0);
    expect(defaultSize('phone')).toBe(2);
    expect(defaultSize(undefined)).toBe(0);
    expect([SMALLEST, BIGGEST]).toEqual([-2, 10]);
  });
  it('a kept size is used when it is a whole number in range', () => {
    expect(sizeOf('3', 'mac')).toBe(3);
    expect(sizeOf(-2, 'phone')).toBe(-2);
    expect(sizeOf('10', 'mac')).toBe(10);
    expect(sizeOf('0', 'phone')).toBe(0);
  });
  it('nothing kept, or a bad or out-of-range value, gives the default', () => {
    for (const bad of [null, undefined, '', '  ', 'big', '2.5', '11', '-3', NaN]) {
      expect(sizeOf(bad, 'phone')).toBe(2);
      expect(sizeOf(bad, 'mac')).toBe(0);
    }
  });
  it('the slider: its range, its value, and Usual size only when moved', () => {
    const usual = textSizeHtml(2, 'phone');
    expect(usual).toBe('<h3 class="sh">Text size</h3><div class="text-size"><span class="small-a" aria-hidden="true">A</span><input type="range" id="text-size" min="-2" max="10" step="1" value="2" aria-label="Text size"><span class="big-a" aria-hidden="true">A</span></div>');
    expect(textSizeHtml(6, 'phone')).toContain('value="6"');
    expect(textSizeHtml(6, 'phone')).toMatch(/<\/div> <button type="button" class="text-btn" data-act="text-usual">Usual size<\/button>$/);
    expect(textSizeHtml(0, 'mac')).not.toContain('Usual size');
    expect(textSizeHtml(4, 'mac')).toContain('Usual size');
  });
});
