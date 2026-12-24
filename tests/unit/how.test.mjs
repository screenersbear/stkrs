import { describe, expect, it } from 'vitest';
import { HOW, howHtml } from '../../ui/logic/how-html.mjs';
import { opensByItself } from '../../ui/logic/became.mjs';
import { dotSvg, INK, ringSvg } from '../../ui/logic/dots.mjs';
import { icon } from '../../ui/logic/icons.mjs';

describe('how it works', () => {
  it('names each thing he can do, in plain words', () => {
    expect(HOW.map((h) => h.name)).toEqual(['Jot', 'Title and shelf', 'Search', 'The dot', 'Tick', 'Order', 'Press and hold', 'Attach', 'Archive', 'Bin', 'Weekly review', 'Page', 'Take it to a new note', 'Log', 'Projects', 'Notebook', 'Room to write', 'Stages', 'Project updates', 'Next phase', 'Color', 'Share', 'Text size', 'Small window', 'Keys', 'Rings']);
    for (const h of HOW) expect(h.words.length).toBeGreaterThan(40);
    expect(Object.isFrozen(HOW)).toBe(true);
  });
  it('draws each beside its dot, a plain ring for the hairline ones', () => {
    const html = howHtml();
    expect(html).toContain('<span class="sh">How it works</span>');
    expect(html.match(/<li>/g)).toHaveLength(HOW.length);
    expect(html).toContain('<b>The dot</b>Open a note and tap the small dot');
    expect(html).toContain('stroke-width="1.5"');
    expect(html).toContain('data-act="close">Got it</button>');
    expect(html).toContain(`aria-label="Back to the wall">${icon('back')}</button>`);
  });
  it('each thing has its own dot: the kind it is about, a plain ring for moving and the rings', () => {
    expect(HOW.map((h) => h.cut)).toEqual(['full', 'ring', 'hair', 'ring', 'half', 'hair', 'hair', 'points', 'hair', 'hair', 'hair', 'ring', 'full', 'ring', 'hair', 'ring', 'hair', 'hair', 'ring', 'full', 'full', 'ring', 'dot', 'hair', 'points', 'hair']);
    const html = howHtml();
    for (const h of HOW) {
      const svg = h.cut === 'hair' ? ringSvg(20, INK, 1.5) : dotSvg({ color: INK, cut: h.cut }, 20);
      expect(html).toContain(`<li>${svg}<p><b>${h.name}</b>`);
    }
    expect(html).toContain('</li><li>');
    expect(html.startsWith('<div class="sheet-head"><button type="button" class="ring-btn" data-act="close"')).toBe(true);
    expect(html).toContain('<div class="sheet-body how"><ul class="how-list"><li>');
  });
  it('the words for each, in full', () => {
    expect(HOW.map((h) => h.words.split(' ').slice(0, 4).join(' '))).toEqual([
      'Tap the green bar', 'Open a note to', 'The magnifying glass finds', 'Open a note and', 'Open a checklist and', 'Pinned notes come first,', 'Press and hold a', 'The paperclip at the', 'Archive is how a', 'What you delete goes', 'Once a week STKRS', 'Page turns a note', 'Highlight some words in', 'Every page has a', 'A project holds notes', 'Inside a project, the', 'On the Mac a', 'A project has stages,', 'The green bar in', 'Tap what the idea', 'Under More in a', 'Share in a note', 'The slider at the', 'On the Mac and', 'On a keyboard: Command-N', 'One ring for each',
    ]);
    expect(HOW.every((h) => /[.]$/.test(h.words))).toBe(true);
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
