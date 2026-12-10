import { describe, it, expect } from 'vitest';
import { gapOf, addFlexGaps, oldEntry, oldPathOf, splitValues, expandInset, oneMoreStepUp } from '../../engine/logic/old-safari.mjs';

describe('gapOf', () => {
  it('reads one gap for both ways', () => {
    expect(gapOf('display: flex; gap: 12px;')).toEqual({ row: '12px', column: '12px' });
  });
  it('reads a row gap and a column gap', () => {
    expect(gapOf('gap: 4px 10px')).toEqual({ row: '4px', column: '10px' });
  });
  it('reads a gap at the very start and a variable', () => {
    expect(gapOf('gap:var(--route-gap);display:flex')).toEqual({ row: 'var(--route-gap)', column: 'var(--route-gap)' });
  });
  it('ignores row-gap, column-gap and grid-gap', () => {
    expect(gapOf('row-gap: 3px; column-gap: 5px; grid-gap: 7px')).toBeNull();
  });
  it('gives null for nothing', () => {
    expect(gapOf('')).toBeNull();
    expect(gapOf(undefined)).toBeNull();
  });
});

describe('addFlexGaps', () => {
  it('spaces a row with a left margin, after the rule', () => {
    expect(addFlexGaps('.a { display: flex; gap: 12px; }')).toBe('.a { display: flex; gap: 12px; }\n.a > * + * { margin-left: 12px; }');
  });
  it('spaces a column with a top margin, from the row gap', () => {
    expect(addFlexGaps('.a{display:flex;flex-direction:column;gap:4px 9px}')).toBe('.a{display:flex;flex-direction:column;gap:4px 9px}\n.a > * + * { margin-top: 4px; }');
  });
  it('uses the column gap for a row', () => {
    expect(addFlexGaps('.a{display:inline-flex;gap:4px 9px}')).toContain('.a > * + * { margin-left: 9px; }');
  });
  it('spaces every selector of a list', () => {
    expect(addFlexGaps('.a, .b .c { display: flex; gap: 2px }')).toContain('.a > * + *, .b .c > * + * { margin-left: 2px; }');
  });
  it('works inside a media block', () => {
    const out = addFlexGaps('@media (max-width: 9px) { .a { display: flex; gap: 3px } }');
    expect(out).toBe('@media (max-width: 9px) { .a { display: flex; gap: 3px }\n.a > * + * { margin-left: 3px; } }');
  });
  it('leaves grids, flex boxes with no gap or a zero gap, and other rules alone', () => {
    const css = '.g { display: grid; gap: 4px } .f { display: flex } .z { display: flex; gap: 0 } .y { display: flex; gap: 0px } .n { display: flexy; gap: 2px } .m { color: red }';
    expect(addFlexGaps(css)).toBe(css);
  });
  it('does not take a flex-wrap or flex-flow for a display', () => {
    expect(addFlexGaps('.a { flex-flow: row; gap: 2px }')).toBe('.a { flex-flow: row; gap: 2px }');
    expect(addFlexGaps('.a { display: block; flex-wrap: wrap; gap: 2px }')).toBe('.a { display: block; flex-wrap: wrap; gap: 2px }');
  });
  it('gives nothing back for nothing', () => {
    expect(addFlexGaps('')).toBe('');
    expect(addFlexGaps(undefined)).toBe('');
  });
});

describe('oldEntry', () => {
  it('loads the fixes first, then the app', () => {
    expect(oldEntry()).toBe("import '../tools/old-safari-fixes.js';\nimport './app.js';\n");
  });
  it('takes another place for the fixes', () => {
    expect(oldEntry('./fixes.js')).toBe("import './fixes.js';\nimport './app.js';\n");
  });
  it('falls back to the usual place for nothing', () => {
    expect(oldEntry(undefined)).toBe("import '../tools/old-safari-fixes.js';\nimport './app.js';\n");
    expect(oldEntry(null)).toBe(oldEntry());
    expect(oldEntry('')).toBe(oldEntry());
  });
});

describe('oldPathOf', () => {
  it('copies code and styles under old/', () => {
    expect(oldPathOf('app.js')).toBe('old/app.js');
    expect(oldPathOf('logic/words.mjs')).toBe('old/logic/words.mjs');
    expect(oldPathOf('styles/wall.css')).toBe('old/styles/wall.css');
    expect(oldPathOf('data\\idb.js')).toBe('old/data/idb.js');
  });
  it('leaves pictures, fonts, the page and the manifest alone', () => {
    expect(oldPathOf('icon.svg')).toBeNull();
    expect(oldPathOf('fonts/figtree-latin.woff2')).toBeNull();
    expect(oldPathOf('index.html')).toBeNull();
    expect(oldPathOf('manifest.json')).toBeNull();
  });
  it('never copies the copy, or a path outside the site', () => {
    expect(oldPathOf('old/app.js')).toBeNull();
    expect(oldPathOf('../secret.js')).toBeNull();
    expect(oldPathOf('/etc/x.js')).toBeNull();
    expect(oldPathOf('')).toBeNull();
    expect(oldPathOf(undefined)).toBeNull();
  });
  it('does not take a name that only contains js', () => {
    expect(oldPathOf('notes.json')).toBeNull();
    expect(oldPathOf('a.js.map')).toBeNull();
  });
});

describe('splitValues', () => {
  it('splits on spaces', () => {
    expect(splitValues('1px 2px  3px')).toEqual(['1px', '2px', '3px']);
  });
  it('keeps brackets whole', () => {
    expect(splitValues('calc(var(--bar) + 4px) 0 var(--edge)')).toEqual(['calc(var(--bar) + 4px)', '0', 'var(--edge)']);
  });
  it('gives nothing for nothing', () => {
    expect(splitValues('')).toEqual([]);
    expect(splitValues('   ')).toEqual([]);
    expect(splitValues(undefined)).toEqual([]);
  });
});

describe('expandInset', () => {
  it('writes one value out four times', () => {
    expect(expandInset('.a { inset: 0; }')).toBe('.a { top: 0; right: 0; bottom: 0; left: 0; }');
  });
  it('writes two, three and four values the CSS way', () => {
    expect(expandInset('.a{inset:1px 2px}')).toBe('.a{top: 1px; right: 2px; bottom: 1px; left: 2px}');
    expect(expandInset('.a{inset:1px 2px 3px}')).toBe('.a{top: 1px; right: 2px; bottom: 3px; left: 2px}');
    expect(expandInset('.a { inset: var(--bar) 0 0 0; }')).toBe('.a { top: var(--bar); right: 0; bottom: 0; left: 0; }');
  });
  it('keeps !important on each', () => {
    expect(expandInset('.a { inset: 0 !important; }')).toBe('.a { top: 0 !important; right: 0 !important; bottom: 0 !important; left: 0 !important; }');
  });
  it('keeps calc and var whole, and the declarations around it', () => {
    expect(expandInset('.a { color: red; inset: calc(1px + 2px) auto; z-index: 2 }')).toBe('.a { color: red; top: calc(1px + 2px); right: auto; bottom: calc(1px + 2px); left: auto; z-index: 2 }');
  });
  it('leaves inset-inline, safe-area-inset and box-shadow inset alone', () => {
    const css = '.a { inset-inline: 0; padding: env(safe-area-inset-top); box-shadow: inset 0 0 1px red; }';
    expect(expandInset(css)).toBe(css);
  });
  it('leaves more than four values alone', () => {
    expect(expandInset('.a { inset: 1 2 3 4 5; }')).toBe('.a { inset: 1 2 3 4 5; }');
  });
  it('gives nothing back for nothing', () => {
    expect(expandInset('')).toBe('');
    expect(expandInset(undefined)).toBe('');
  });
});

describe('oneMoreStepUp', () => {
  it('points a font one more folder up, quoted or not', () => {
    expect(oneMoreStepUp('src: url("../fonts/a.woff2")')).toBe('src: url("../../fonts/a.woff2")');
    expect(oneMoreStepUp("src: url('../fonts/a.woff2')")).toBe("src: url('../../fonts/a.woff2')");
    expect(oneMoreStepUp('src: url( ../fonts/a.woff2)')).toBe('src: url(../../fonts/a.woff2)');
  });
  it('changes every one', () => {
    expect(oneMoreStepUp('url(../a) url(../b)')).toBe('url(../../a) url(../../b)');
  });
  it('leaves pictures in the page, full addresses and nothing alone', () => {
    expect(oneMoreStepUp('url(data:image/svg+xml,x) url(https://a/b) url(#m)')).toBe('url(data:image/svg+xml,x) url(https://a/b) url(#m)');
    expect(oneMoreStepUp('')).toBe('');
    expect(oneMoreStepUp(undefined)).toBe('');
  });
});

describe('the old copy, with spaces where CSS allows them', () => {
  it('reads a two-way gap with many spaces between', () => {
    expect(gapOf('gap: 4px   10px')).toEqual({ row: '4px', column: '10px' });
  });
  it('takes spaces around the colons of display and flex-direction', () => {
    expect(addFlexGaps('.a { display : flex; flex-direction : column; gap: 3px }')).toContain('.a > * + * { margin-top: 3px; }');
    expect(addFlexGaps('.a { display: flex; flex-direction: column; gap: 5px 1px }')).toContain('margin-top: 5px;');
  });
  it('spaces a gap that only ends or starts with zero', () => {
    expect(addFlexGaps('.a { display: flex; gap: 10px }')).toContain('margin-left: 10px;');
    expect(addFlexGaps('.a { display: flex; gap: 0.5em }')).toContain('margin-left: 0.5em;');
  });
  it('writes out an inset at the very start, and leaves an empty one', () => {
    expect(expandInset('inset: 0;')).toBe('top: 0; right: 0; bottom: 0; left: 0;');
    expect(expandInset('.a { inset:  !important; }')).toBe('.a { inset:  !important; }');
  });
});
