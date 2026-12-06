import { describe, expect, it } from 'vitest';
import { HOW, howHtml, opensByItself } from '../../ui/logic/how-html.mjs';

describe('how it works', () => {
  it('names each thing he can do, in plain words', () => {
    expect(HOW.map((h) => h.name)).toEqual(['Jot', 'The big dot', 'Tick', 'Move', 'Grow', 'Next phase', 'Rings']);
    for (const h of HOW) expect(h.words.length).toBeGreaterThan(40);
    expect(Object.isFrozen(HOW)).toBe(true);
  });
  it('draws each beside its dot, a plain ring for the hairline ones', () => {
    const html = howHtml();
    expect(html).toContain('<span class="sh">How it works</span>');
    expect(html.match(/<li>/g)).toHaveLength(HOW.length);
    expect(html).toContain('<b>The big dot</b>Open a note and tap the big dot');
    expect(html).toContain('stroke-width="1.5"');
    expect(html).toContain('data-act="close">Got it</button>');
    expect(html).toContain('aria-label="Back to the wall"');
  });
  it('escapes its words', () => {
    expect(howHtml()).toContain('tap &quot;done&quot; to see them');
  });
  it('opens by itself only the first time, and never for the tests', () => {
    expect(opensByItself({ seen: false, automated: false })).toBe(true);
    expect(opensByItself({ seen: true, automated: false })).toBe(false);
    expect(opensByItself({ seen: false, automated: true })).toBe(false);
    expect(opensByItself({})).toBe(true);
    expect(opensByItself()).toBe(true);
  });
});
