import { describe, expect, it } from 'vitest';
import {
  CUTS, INK, KIND_WORDS, OWN_SHELF, SHELF_DOTS, cutOf, dotColor, dotShapes, dotSvg, KINDS_SHOWN, lookOfScrap, ringSvg,
} from '../../ui/logic/dots.mjs';
import { icon, ICON_IDS } from '../../ui/logic/icons.mjs';

const scrap = (n, shelf, extra = {}) => ({ id: `20261202-1400${String(n).padStart(2, '0')}-aaaa`, shelf, kind: 'note', pinned: false, ...extra });

describe('colors and cuts', () => {
  it('each shelf has its color from the handoff', () => {
    expect(SHELF_DOTS).toEqual({ 'Clients & calls': '#A1062A', 'Shoots & looks': '#FF8A3D', Video: '#6B3FD9', Writing: '#13803F',
      Apps: '#313D45', 'Lists & errands': '#F6CF3A', Ideas: '#57BDA2' });
    expect(dotColor('Video')).toBe('#6B3FD9');
    expect(dotColor('Zines')).toBe(OWN_SHELF);
    expect(dotColor('')).toBe('#57BDA2');
    expect(dotColor(undefined)).toBe('#57BDA2');
  });
  it('the cut is the kind', () => {
    expect(CUTS).toEqual({ note: 'full', points: 'dot', list: 'half', page: 'ring' });
    expect(cutOf('points')).toBe('dot');
    expect(cutOf('list')).toBe('half');
    expect(cutOf('page')).toBe('ring');
    expect(cutOf('note')).toBe('full');
    expect(cutOf('poster')).toBe('full');
    expect(KIND_WORDS).toEqual({ full: 'a line', dot: 'points', half: 'a checklist', ring: 'a page' });
  });
  it('a scrap\'s look', () => {
    expect(lookOfScrap({ shelf: 'Writing', kind: 'page', pinned: true })).toEqual({ color: '#13803F', cut: 'ring', pinned: true });
    expect(lookOfScrap({ shelf: 'Apps', kind: 'list' })).toEqual({ color: INK, cut: 'half', pinned: false });
  });
});

describe('drawing one dot', () => {
  it('a full dot fills its circle', () => {
    expect(dotShapes({ color: '#A1062A', cut: 'full' }, 52)).toBe('<circle cx="26" cy="26" r="26" fill="#A1062A"/>');
    expect(dotShapes({}, 20, 10, 5)).toBe('<circle cx="20" cy="15" r="10" fill="#313D45"/>');
  });
  it('a list is a thin ring with its left half filled, mango a step darker in the ring', () => {
    expect(dotShapes({ color: '#A1062A', cut: 'half' }, 52)).toBe('<circle cx="26" cy="26" r="22.88" fill="none" stroke="#A1062A" stroke-width="6.24"/><path d="M26 0A26 26 0 0 0 26 52Z" fill="#A1062A"/>');
    expect(dotShapes({ color: '#F6CF3A', cut: 'half' }, 20)).toContain('stroke="#E0B520"');
    expect(dotShapes({ color: '#F6CF3A', cut: 'half' }, 20)).toContain('fill="#F6CF3A"');
  });
  it('a page is a thick ring', () => {
    expect(dotShapes({ color: '#13803F', cut: 'ring' }, 52)).toBe('<circle cx="26" cy="26" r="18.72" fill="none" stroke="#13803F" stroke-width="14.56"/>');
  });
  it('pinned adds one ink hairline at 45 degrees, past the dot on both sides', () => {
    const pinned = dotShapes({ color: '#A1062A', cut: 'full', pinned: true }, 52);
    expect(pinned).toContain('<line class="hair" x1="-21.84" y1="73.84" x2="73.84" y2="-21.84" stroke="#313D45" stroke-width="1"/>');
    expect(dotShapes({ cut: 'full', pinned: false }, 52)).not.toContain('line');
  });
  it('wrapped in an svg, and an empty ring', () => {
    expect(dotSvg({ color: '#0A4FD6', cut: 'full' })).toBe('<svg class="dot" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#0A4FD6"/></svg>');
    expect(dotSvg({ cut: 'full' }, 96)).toContain('width="96"');
    expect(ringSvg()).toBe('<svg class="dot" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9.5" fill="none" stroke="#313D45" stroke-width="1"/></svg>');
    expect(ringSvg(18, '#A1062A', 1.5)).toContain('r="8.25" fill="none" stroke="#A1062A" stroke-width="1.5"');
  });
});

describe('a scrap\'s look', () => {
  it('color from the shelf, cut from the kind, pinned carried over', () => {
    expect(lookOfScrap(scrap(1, 'Video', { pinned: true, kind: 'list' }))).toEqual({ color: '#6B3FD9', cut: 'half', pinned: true });
    expect(lookOfScrap(scrap(2, ''))).toEqual({ color: '#57BDA2', cut: 'full', pinned: false });
    expect(lookOfScrap({ shelf: 'Zines', kind: 'nope' })).toEqual({ color: OWN_SHELF, cut: 'full', pinned: false });
  });
});

describe('line icons', () => {
  it('each icon is one even line on a 24 grid; an unknown one is the plus', () => {
    expect(ICON_IDS).toEqual(['search', 'options', 'add', 'back', 'pin', 'grow', 'write', 'move', 'done', 'undo', 'archive', 'attach', 'close', 'share', 'sidebar', 'color', 'more', 'project', 'bin', 'heading', 'bullet', 'checkbox', 'bold', 'italic']);
    expect(icon('search')).toBe('<svg class="icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="5.5"/><line x1="15" y1="15" x2="19.5" y2="19.5"/></svg>');
    expect(icon('nope')).toBe(icon('add'));
    expect(icon('done', 18)).toContain('width="18" height="18"');
    for (const id of ICON_IDS) expect(icon(id)).toMatch(/^<svg class="icon".*<\/svg>$/);
  });
});

describe('points and the kinds', () => {
  it('a points dot is a thin ring with a small full dot in the middle', () => {
    expect(dotShapes({ color: '#0A4FD6', cut: 'dot' }, 20)).toBe('<circle cx="10" cy="10" r="8.8" fill="none" stroke="#0A4FD6" stroke-width="2.4"/><circle cx="10" cy="10" r="4.2" fill="#0A4FD6"/>');
    expect(dotShapes({ color: '#F6CF3A', cut: 'dot' }, 10)).toContain('stroke="#E0B520"');
    expect(dotShapes({ color: '#F6CF3A', cut: 'dot' }, 10)).toContain('r="2.1" fill="#F6CF3A"');
  });
  it('the four kinds in order, each with its cut and its name', () => {
    expect(KINDS_SHOWN.map((k) => [k.kind, k.cut, k.name])).toEqual([
      ['note', 'full', 'a line'], ['points', 'dot', 'points'], ['list', 'half', 'a checklist'], ['page', 'ring', 'a page']]);
    expect(Object.isFrozen(KINDS_SHOWN)).toBe(true);
  });
});
