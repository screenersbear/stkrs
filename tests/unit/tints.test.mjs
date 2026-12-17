import { describe, expect, it } from 'vitest';
import { cardStyle, shelfWash, TINT_IDS, TINTS, tintHex, withTint } from '../../ui/logic/dots.mjs';
import { readScrap, tidy, writeScrap } from '../../ui/logic/scrap-format.mjs';
import { actionsHtml, scrapHtml, tintHtml } from '../../ui/logic/scrap-html.mjs';
import { cardHtml } from '../../ui/logic/card-html.mjs';
import { nearlyHtml, rowHtml } from '../../ui/logic/row-html.mjs';
import { icon } from '../../ui/logic/icons.mjs';

const ID = '20261214-011600-abcd';
const note = (extra = {}) => tidy({ id: ID, made: '2026-12-14T01:16:00.000Z', changed: '2026-12-14T01:16:00.000Z', kind: 'note', shelf: 'Ideas', text: 'the doubt', ...extra });

describe('the tints (a note\'s own color)', () => {
  it('are light papers with ids, names and hexes', () => {
    expect(TINT_IDS).toEqual(['butter', 'peach', 'rose', 'lilac', 'mist', 'mint', 'stone']);
    for (const t of TINTS) expect(t.hex).toMatch(/^#[0-9A-F]{6}$/);
    expect(Object.isFrozen(TINTS)).toBe(true);
  });
  it('tintHex gives the paper, or nothing', () => {
    expect(tintHex({ tint: 'rose' })).toBe('#F9D3D8');
    expect(tintHex({ tint: '' })).toBe('');
    expect(tintHex({ tint: 'neon' })).toBe('');
    expect(tintHex({})).toBe('');
    expect(tintHex(null)).toBe('');
  });
  it('cardStyle keeps the shelf color and its wash, and adds the tint paper only with a tint', () => {
    expect(cardStyle({ shelf: 'Ideas' })).toBe('--shelf: #57BDA2; --shelf-wash: #E9F6F3');
    expect(cardStyle({ shelf: 'Ideas', tint: 'butter' })).toBe('--shelf: #57BDA2; --shelf-wash: #E9F6F3; --wash: #FCEFA8');
    expect(cardStyle({ shelf: 'Ideas', tint: 'neon' })).toBe('--shelf: #57BDA2; --shelf-wash: #E9F6F3');
    expect(cardStyle(undefined)).toBe('--shelf: #57BDA2; --shelf-wash: #E9F6F3');
  });
  it('shelfWash is 13% of the color in white, worked out without color-mix (iOS 12)', () => {
    expect(shelfWash('#000000')).toBe('#DEDEDE');
    expect(shelfWash('#FFFFFF')).toBe('#FFFFFF');
    expect(shelfWash('#ff8a3d')).toBe('#FFF0E6'); // lowercase reads the same
    expect(shelfWash('#A1062A')).toBe('#F3DFE3');
  });
  it('shelfWash turns anything that is not #RRGGBB to white', () => {
    for (const bad of ['', 'red', '#FFF', '#GGGGGG', '#1234567', null, undefined, 42]) expect(shelfWash(bad)).toBe('#FFFFFF');
  });
});

describe('withTint', () => {
  it('sets a tint and marks the change', () => {
    const next = withTint(note(), 'mint', 'later');
    expect(next.tint).toBe('mint');
    expect(next.changed).toBe('later');
  });
  it('takes it off with an empty id', () => {
    expect(withTint(note({ tint: 'mint' }), '', 'later').tint).toBe('');
  });
  it('changes nothing for the same tint or an unknown one', () => {
    const n = note({ tint: 'mint' });
    expect(withTint(n, 'mint', 'later')).toBe(n);
    expect(withTint(n, 'neon', 'later')).toBe(n);
    expect(withTint(n, undefined, 'later')).toBe(n);
    const plain = { id: ID };
    expect(withTint(plain, '', 'later')).toBe(plain);
    expect(withTint(plain, 'neon', 'later')).toBe(plain);
  });
});

describe('tint: in the file', () => {
  it('is written only when picked, and read back', () => {
    expect(writeScrap(note())).not.toContain('tint:');
    const file = writeScrap(note({ tint: 'peach' }));
    expect(file).toContain('\ntint: peach\n');
    expect(readScrap(file).tint).toBe('peach');
  });
  it('sits after files, before the old sticker lines', () => {
    const file = writeScrap(note({ tint: 'peach' }));
    expect(file.indexOf('files:')).toBeLessThan(file.indexOf('tint:'));
    expect(file.indexOf('tint:')).toBeLessThan(file.indexOf('sticker:'));
  });
  it('tidies case and refuses junk', () => {
    expect(note({ tint: 'Rose' }).tint).toBe('rose');
    expect(note({ tint: 'two words' }).tint).toBe('');
    expect(note({ tint: 42 }).tint).toBe('');
    expect(note().tint).toBe('');
  });
  it('keeps a color a newer version knows, so nothing is lost', () => {
    expect(readScrap(writeScrap(note({ tint: 'teal' }))).tint).toBe('teal');
  });
});

describe('the Color button and panel', () => {
  it('Color is the last button behind More', () => {
    expect(actionsHtml(note())).not.toContain('data-act="color"');
    const html = actionsHtml(note(), { open: 'more' });
    expect(html.lastIndexOf('data-act="color"')).toBeGreaterThan(html.indexOf('data-act="bin"'));
    expect(html).toMatch(/data-act="color" aria-label="Color" aria-expanded="false"/);
  });
  it('the icon is a half-filled circle', () => {
    expect(icon('color')).toContain('fill="currentColor"');
  });
  it('the panel lists Shelf then every tint, the chosen one pressed', () => {
    const html = tintHtml(note({ tint: 'lilac' }));
    expect(html).toContain('data-tint=""');
    for (const t of TINTS) expect(html).toContain(`data-tint="${t.id}"`);
    expect(html).toContain('data-tint="lilac" aria-pressed="true"');
    expect(html).toContain('data-tint="" aria-pressed="false"');
    expect(html).toContain('color-mix(in srgb, #57BDA2 13%, #fff)');
  });
  it('with no tint (or an unknown one), Shelf is pressed', () => {
    expect(tintHtml(note())).toContain('data-tint="" aria-pressed="true"');
    expect(tintHtml(note({ tint: 'teal' }))).toContain('data-tint="" aria-pressed="true"');
  });
  it('opens in the note only when asked', () => {
    expect(scrapHtml(note(), {})).not.toContain('tint-panel');
    expect(scrapHtml(note(), { open: 'color' })).toContain('tint-panel');
  });
});

describe('the color on the wall', () => {
  it('a card wears its tint', () => {
    expect(cardHtml(note({ tint: 'rose' }))).toContain('--wash: #F9D3D8');
    expect(cardHtml(note())).not.toContain('--wash');
  });
  it('a row and a nearly-done line wear it too', () => {
    expect(rowHtml(note({ tint: 'mist' }))).toContain('--wash: #D7E4F5');
    expect(nearlyHtml(note({ kind: 'list', tint: 'mist' }), { share: 0.8, left: 1 })).toContain('--wash: #D7E4F5');
  });
});
