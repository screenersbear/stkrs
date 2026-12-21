// EVERY SCRAP IS A DOT (the Dots look, Starky's pick on 2026-12-02, after the Walter Marti-Süess card and the split
// circles grid). The color is the shelf, the cut is the kind, and a pinned scrap has one ink hairline through it at
// 45 degrees. Pure data and SVG strings; the styles only place them.
//   a line (note)      a full dot
//   points             a thin ring with a small dot in its centre
//   a checklist (list) a thin ring with its left half filled
//   a page             a thick ring

export const INK = '#313D45';
export const PAPER = '#FAFAF7';

// One color per shelf. A shelf Mother or he named gets the slate, and its name is always written beside it.
export const SHELF_DOTS = Object.freeze({
  'Clients & calls': '#A1062A',
  'Shoots & looks': '#FF8A3D',
  Video: '#6B3FD9', // violet, the icon's (Starky, 2026-12-06; was cobalt #0A4FD6)
  Writing: '#13803F',
  Apps: INK,
  'Lists & errands': '#F6CF3A',
  Ideas: '#57BDA2',
});
export const OWN_SHELF = '#6B7780';
// Mango is light on paper: its thin parts (a list's ring) are drawn a step darker so they still read on a phone.
// (Mango and teal took the softer tones of the rings mockup Starky approved on 2026-12-05.)
const THIN = { '#F6CF3A': '#E0B520' };

export const dotColor = (shelf) => SHELF_DOTS[shelf] ?? (shelf ? OWN_SHELF : SHELF_DOTS.Ideas);

// A NOTE'S OWN COLOR (Starky, 2026-12-14: "a color to change the color of the page/sticker"). Color on the bottom row
// of an open note paints the card on the wall and the open note in one of these light papers (header `tint:`). The dot
// keeps its shelf color, so the shelf still reads. No tint = washed in the shelf color, as before.
export const TINTS = Object.freeze([
  { id: 'butter', name: 'Butter', hex: '#FCEFA8' },
  { id: 'peach', name: 'Peach', hex: '#FDDCC4' },
  { id: 'rose', name: 'Rose', hex: '#F9D3D8' },
  { id: 'lilac', name: 'Lilac', hex: '#E3DAF5' },
  { id: 'mist', name: 'Mist', hex: '#D7E4F5' },
  { id: 'mint', name: 'Mint', hex: '#D3ECD9' },
  { id: 'stone', name: 'Stone', hex: '#E6E3DA' },
]);
export const TINT_IDS = Object.freeze(TINTS.map((t) => t.id));
// The paper of a scrap's tint, or '' when it has none (or one this version does not know).
export const tintHex = (scrap) => TINTS.find((t) => t.id === scrap?.tint)?.hex ?? '';
// The scrap with a tint picked ('' takes it off). An unknown color changes nothing.
export function withTint(scrap, id, now) {
  const tint = TINT_IDS.includes(id) ? id : id === '' ? '' : (scrap.tint ?? '');
  return tint === (scrap.tint ?? '') ? scrap : { ...scrap, tint, changed: now };
}
// A card's wash: 13% of its shelf color in white (not color-mix: iOS 12, 2026-12-17). Not #RRGGBB: white.
export function shelfWash(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex ?? ''));
  return m ? `#${[0, 2, 4].map((at) => Math.round(parseInt(m[1].slice(at, at + 2), 16) * 0.13 + 221.85).toString(16).padStart(2, '0')).join('').toUpperCase()}` : '#FFFFFF';
}
// The card's style: its shelf color (the wash and the dot) and, with a tint, the paper that replaces the wash.
export const cardStyle = (scrap) => `--shelf: ${dotColor(scrap?.shelf)}; --shelf-wash: ${shelfWash(dotColor(scrap?.shelf))}${tintHex(scrap) ? `; --wash: ${tintHex(scrap)}` : ''}`;

export const CUTS = Object.freeze({ note: 'full', points: 'dot', list: 'half', page: 'ring' });
export const cutOf = (kind) => CUTS[kind] ?? 'full';
export const KIND_WORDS = Object.freeze({ full: 'a line', dot: 'points', half: 'a checklist', ring: 'a page' });
// The four kinds in the order he reads them (the kind picker, the key): the stored word, its cut, its name.
export const KINDS_SHOWN = Object.freeze(['note', 'points', 'list', 'page'].map((kind) => ({ kind, cut: CUTS[kind], name: KIND_WORDS[CUTS[kind]] })));

const n = (v) => Number(v.toFixed(2));

// The shapes of one dot of size s at (x, y) (its top left), without the svg around it.
export function dotShapes({ color = INK, cut = 'full', pinned = false }, s, x = 0, y = 0) {
  const r = s / 2;
  const cx = n(x + r);
  const cy = n(y + r);
  let body;
  if (cut === 'half') {
    body = `<circle cx="${cx}" cy="${cy}" r="${n(r * 0.88)}" fill="none" stroke="${THIN[color] ?? color}" stroke-width="${n(s * 0.12)}"/>`
      + `<path d="M${cx} ${n(y)}A${n(r)} ${n(r)} 0 0 0 ${cx} ${n(y + s)}Z" fill="${color}"/>`;
  } else if (cut === 'dot') {
    body = `<circle cx="${cx}" cy="${cy}" r="${n(r * 0.88)}" fill="none" stroke="${THIN[color] ?? color}" stroke-width="${n(s * 0.12)}"/>`
      + `<circle cx="${cx}" cy="${cy}" r="${n(r * 0.42)}" fill="${color}"/>`;
  } else if (cut === 'ring') {
    body = `<circle cx="${cx}" cy="${cy}" r="${n(r * 0.72)}" fill="none" stroke="${color}" stroke-width="${n(s * 0.28)}"/>`;
  } else {
    body = `<circle cx="${cx}" cy="${cy}" r="${n(r)}" fill="${color}"/>`;
  }
  const hair = pinned
    ? `<line class="hair" x1="${n(x - s * 0.42)}" y1="${n(y + s * 1.42)}" x2="${n(x + s * 1.42)}" y2="${n(y - s * 0.42)}" stroke="${INK}" stroke-width="1"/>`
    : '';
  return body + hair;
}

// One dot on its own, size s pixels. look: { color, cut, pinned }.
export function dotSvg(look, s = 20) {
  return `<svg class="dot" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-hidden="true">${dotShapes(look, s)}</svg>`;
}

// A scrap's dot look.
export const lookOfScrap = (scrap) => ({ color: dotColor(scrap.shelf), cut: cutOf(scrap.kind), pinned: !!scrap.pinned });

// A small solid diamond: a project update (handoff 27), on the green box's Update switch and in the Stages list.
export const diamondSvg = (s = 12) => `<svg class="dot" width="${s}" height="${s}" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 .8 11.2 6 6 11.2.8 6z" fill="currentColor"/></svg>`;

// An empty ring: a choice not taken yet ("what it became", a list item to do, the Keep import).
export function ringSvg(s = 20, color = INK, width = 1) {
  const r = s / 2;
  return `<svg class="dot" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-hidden="true"><circle cx="${r}" cy="${r}" r="${n(r - width / 2)}" fill="none" stroke="${color}" stroke-width="${width}"/></svg>`;
}
