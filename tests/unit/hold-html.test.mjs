// PRESS AND HOLD ON THE WALL (Starky, 2026-12-16): a held card's options. Made-up notes only.
import { describe, it, expect } from 'vitest';
import { HOLD_MS, HOLD_SLOP, movedOff, heldName, heldColors, deleteAsk, deleteAllAsk, holdMenuHtml } from '../../ui/logic/hold-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { TINTS } from '../../ui/logic/dots.mjs';
import { WALL_COLORS } from '../../ui/logic/projects.mjs';

const P = '20261216-010000-proj';
const note = (over = {}) => tidy({ id: '20261216-010000-aaaa', made: '2026-12-16T01:00:00.000Z', shelf: 'Ideas', text: 'Made-up loose thought', ...over });
const project = (over = {}) => tidy({ id: P, kind: 'project', title: 'Made-up shoot', made: '2026-12-16T01:00:00.000Z', ...over });
const inside = (n) => Array.from({ length: n }, (_, i) => note({ id: `20261216-01000${i}-in0${i}`, project: P }));

describe('how long and how still a hold is', () => {
  it('half a second, ten pixels', () => {
    expect(HOLD_MS).toBe(500);
    expect(HOLD_SLOP).toBe(10);
  });
  it('a finger that stays near is still a hold', () => {
    expect(movedOff({ x: 10, y: 10 }, { x: 10, y: 10 })).toBe(false);
    expect(movedOff({ x: 10, y: 10 }, { x: 16, y: 18 })).toBe(false); // exactly 10 away
  });
  it('a finger that wanders is a scroll', () => {
    expect(movedOff({ x: 10, y: 10 }, { x: 10, y: 21 })).toBe(true);
    expect(movedOff({ x: 0, y: 0 }, { x: 5, y: 0 }, 4)).toBe(true);
  });
  it('a missing point lets go', () => {
    expect(movedOff(null, { x: 0, y: 0 })).toBe(true);
    expect(movedOff({ x: 0, y: 0 }, undefined)).toBe(true);
  });
});

describe('what the options call the card', () => {
  it('a project by its name', () => {
    expect(heldName(project())).toBe('Made-up shoot');
    expect(heldName(project({ title: '' }))).toBe('A project');
  });
  it('a note by its title, else its first line of words without marks', () => {
    expect(heldName(note({ title: 'The doubt' }))).toBe('The doubt');
    expect(heldName(note({ text: '\n# Heading here\nmore' }))).toBe('Heading here');
    expect(heldName(note({ text: '- [x] milk\n- [ ] eggs' }))).toBe('milk');
  });
  it('a long line is cut with an ellipsis', () => {
    const name = heldName(note({ text: 'word '.repeat(30) }));
    expect(name.length).toBe(60);
    expect(name.endsWith('…')).toBe(true);
  });
  it('a note with no words, or nothing at all', () => {
    expect(heldName(note({ text: '' }))).toBe('This note');
    expect(heldName(undefined)).toBe('This note');
  });
});

describe('the colors to pick from', () => {
  it('a sticker: Shelf first, then the papers, the one it has pressed', () => {
    const colors = heldColors(note({ tint: 'rose' }));
    expect(colors.map((c) => c.id)).toEqual(['', ...TINTS.map((t) => t.id)]);
    expect(colors[0]).toMatchObject({ name: 'Shelf', on: false });
    expect(colors[0].fill).toContain('#57BDA2');
    expect(colors.filter((c) => c.on).map((c) => c.id)).toEqual(['rose']);
  });
  it('a sticker with no paper, or one this version does not know, is on Shelf', () => {
    expect(heldColors(note()).find((c) => c.on).id).toBe('');
    expect(heldColors(note({ tint: 'neon' })).find((c) => c.on).id).toBe('');
    expect(heldColors(undefined).find((c) => c.on).id).toBe('');
  });
  it('a folder: its wall colors, Mint unless it has another', () => {
    expect(heldColors(project()).map((c) => c.id)).toEqual(WALL_COLORS.map((c) => c.id));
    expect(heldColors(project()).find((c) => c.on).id).toBe('mint');
    expect(heldColors(project({ wallColor: 'peach' })).find((c) => c.on)).toMatchObject({ id: 'peach', name: 'Peach', fill: '#FBE9DD' });
  });
});

describe('what Delete asks', () => {
  it('a note goes to the Bin', () => {
    expect(deleteAsk(note({ title: 'The doubt' }))).toEqual({ title: 'Delete this note?', words: '"The doubt" goes to the Bin for 30 days, then for good.', yes: 'Delete' });
  });
  it('a folder with stickers asks what becomes of them: keep them, or delete them too', () => {
    const asked = deleteAsk(project(), [project(), ...inside(3)]);
    expect(asked).toMatchObject({ title: 'Delete Made-up shoot?', words: 'The folder goes to the Bin for 30 days, with its stages and its log. What happens to what is in it?', yes: '' });
    expect(asked.picks).toEqual([
      { id: 'keep', label: 'Keep its 3 stickers', words: 'They go back on the main wall, as they are.' },
      { id: 'all', label: 'Delete its 3 stickers too', words: 'Every note and page in it goes to the Bin with it, for 30 days.' }]);
  });
  it('one sticker is said as one', () => {
    const picks = deleteAsk(project(), [project(), ...inside(1)]).picks;
    expect(picks.map((p) => p.label)).toEqual(['Keep its sticker', 'Delete its sticker too']);
    expect(picks[0].words).toBe('It goes back on the main wall, as it is.');
  });
  it('an empty folder just asks yes or no', () => {
    expect(deleteAsk(project())).toEqual({ title: 'Delete Made-up shoot?', words: 'The folder goes to the Bin for 30 days, with its stages and its log. Nothing is in it.', yes: 'Delete project' });
    expect(deleteAsk(project(), [project()]).picks).toBeUndefined();
  });
  it('archived stickers count too: they go with the folder', () => {
    const gone = { ...inside(1)[0], id: 'old', archived: '2026-12-01T00:00:00.000Z' };
    expect(deleteAsk(project(), [project(), ...inside(2), gone]).picks[0].label).toBe('Keep its 3 stickers');
  });
});

describe('the second ask before its stickers go', () => {
  it('says how many, and that they can be put back', () => {
    expect(deleteAllAsk(project(), [project(), ...inside(3)])).toEqual({ title: 'Delete all 3 stickers too?', words: 'Every note and page in Made-up shoot goes to the Bin with it. You can put them back for 30 days.', yes: 'Delete all 3' });
    expect(deleteAllAsk(project(), [project(), ...inside(1)])).toMatchObject({ title: 'Delete its sticker too?', yes: 'Delete it' });
  });
  it('bad input: no project or no scraps', () => {
    expect(deleteAllAsk(project()).title).toBe('Delete all 0 stickers too?');
    expect(() => deleteAllAsk(undefined)).not.toThrow();
  });
});

describe('the options popup', () => {
  it('a sticker: name, Color, Open, Move, Pin, Archive, Delete, Not now', () => {
    const html = holdMenuHtml(note({ title: 'The <doubt>', tint: 'mint' }));
    expect(html).toContain('role="dialog"');
    expect(html).toContain('>Sticker<');
    expect(html).toContain('The &lt;doubt&gt;');
    expect(html).toContain('>Color<');
    expect(html).toContain('data-hold-color="mint" aria-pressed="true"');
    expect(html).toContain('data-hold-color="" aria-pressed="false"');
    expect([...html.matchAll(/data-hold="(\w+)"/g)].map((m) => m[1])).toEqual(['open', 'move', 'pin', 'archive', 'delete', 'no']);
    expect(html).toContain('>Pin<');
    expect(html).not.toContain('Colour');
    expect(html).not.toContain('hold-count');
  });
  it('a pinned sticker offers Unpin; an archived one Restore', () => {
    expect(holdMenuHtml(note({ pinned: true }))).toContain('>Unpin<');
    const html = holdMenuHtml(note({ archived: '2026-12-16T01:00:00.000Z' }));
    expect(html).toContain('data-hold="restore"');
    expect(html).not.toContain('data-hold="archive"');
  });
  it('a folder: Project, its count, wall colors, no Pin', () => {
    const html = holdMenuHtml(project({ wallColor: 'lilac' }), [project(), ...inside(2)]);
    expect(html).toContain('>Project<');
    expect(html).toContain('2 on its wall');
    expect(html).toContain('data-hold-color="lilac" aria-pressed="true"');
    expect([...html.matchAll(/data-hold="(\w+)"/g)].map((m) => m[1])).toEqual(['open', 'rename', 'move', 'archive', 'delete', 'no']);
    expect(holdMenuHtml(project())).toContain('0 on its wall');
  });
});
