// THE COPY FOR OLDER SAFARI (Starky, 2026-12-09: his iPad mini 3 stops at iOS 12.5). The phone site is written for
// today's Safari; the Pages build also writes a copy of it in old/ that iOS 12 can read (tools/build-site.mjs). These
// are the pure steps of that copy. Today's browsers never load it.

// Safari 12 has flex boxes but no gap between their items (that came in Safari 14.1). For each rule that is a flex
// box with a gap, add a rule after it that spaces the items with a margin instead: left in a row, top in a column.
const BLOCK = /([^{}]+)\{([^{}]*)\}/g;

export function gapOf(decls) {
  const m = /(?:^|;)\s*gap\s*:\s*([^;]+)/.exec(String(decls));
  if (!m) return null;
  const [row, column = row] = m[1].trim().split(/\s+/);
  return { row, column };
}

// The box a selector styles, by its last name: `.b` for `.a > .b:not(.c)`, `#v` for `main #v`, `p` for `.a p`.
export function lastName(selector) {
  const last = String(selector ?? '').trim().replace(/\([^()]*\)|\[[^\]]*\]/g, '').split(/[\s>+~]+/).pop() || '';
  const names = last.match(/[.#][\w-]+|^[a-z][\w-]*/gi) || [];
  return names.length ? names[names.length - 1] : '';
}

// What each box is made, by its last name, from the rules that say it: 'row' or 'column' for a flex box, 'grid'.
export function boxKinds(css) {
  const kinds = new Map();
  for (const [, selector, decls] of String(css ?? '').matchAll(BLOCK)) {
    const display = /(?:^|;)\s*display\s*:\s*(?:inline-)?(flex|grid)\b/.exec(decls);
    const column = /flex-direction\s*:\s*column/.test(decls);
    for (const part of selector.split(',')) {
      const name = lastName(part);
      if (!name) continue;
      if (display) kinds.set(name, display[1] === 'grid' || kinds.get(name) === 'grid' ? 'grid' : column ? 'column' : 'row');
      else if (column && kinds.get(name) === 'row') kinds.set(name, 'column');
    }
  }
  return kinds;
}

// The boxes pushed to the far end of a row with `margin-left: auto` wherever they are (a rule naming only them, like
// the top bar's `.bar-end`). A margin standing in for a gap must not take that from them, so it is given back after.
export function pushedRight(css) {
  const names = new Set();
  for (const [, selector, decls] of String(css ?? '').matchAll(BLOCK)) {
    const m = /(?:^|;)\s*margin(-left)?\s*:\s*([^;]+)/.exec(decls);
    if (!m) continue;
    const parts = splitValues(m[2].replace(/!important/, ''));
    const left = m[1] ? parts[0] : parts[[0, 0, 1, 1, 3][parts.length]];
    if (left !== 'auto') continue;
    for (const part of selector.split(',')) if (/^[.#]/.test(part.trim()) && lastName(part) === part.trim()) names.add(part.trim());
  }
  return names;
}

// A rule with a gap and no display of its own (the box is made a flex box by another rule, like the Mac's note buttons
// grouped with `gap: 30px`) is spaced too, when every box it names is a flex box somewhere in the sheets (kinds: from
// boxKinds of all of them; this sheet alone when not given).
export function addFlexGaps(css, kinds = boxKinds(css), pushed = pushedRight(css)) {
  return String(css ?? '').replace(BLOCK, (whole, selector, decls) => {
    const own = /(?:^|;)\s*display\s*:/.test(decls);
    if (own && !/(?:^|;)\s*display\s*:\s*(?:inline-)?flex\b/.test(decls)) return whole;
    const parts = selector.split(',');
    const told = parts.map((part) => kinds.get(lastName(part)));
    if (!own && !told.every((kind) => kind === 'row' || kind === 'column')) return whole;
    const gap = gapOf(decls);
    const column = /flex-direction\s*:\s*column/.test(decls) || (!own && told.every((kind) => kind === 'column'));
    const size = gap && (column ? gap.row : gap.column);
    if (!size || /^0(px)?$/.test(size)) return whole;
    const side = column ? 'top' : 'left';
    const items = parts.map((s) => `${s.trim()} > * + *`).join(', ');
    const back = column ? [] : parts.flatMap((s) => [...pushed].map((name) => `${s.trim()} > ${name}`));
    return `${whole}\n${items} { margin-${side}: ${size}; }${back.length ? `\n${back.join(', ')} { margin-left: auto; }` : ''}`;
  });
}

// Safari 12 has no inset (14.1): write it out as top, right, bottom and left. Values split on spaces outside brackets.
export function splitValues(value) {
  const parts = [];
  let depth = 0;
  let word = '';
  for (const ch of String(value ?? '')) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    if (/\s/.test(ch) && depth === 0) { if (word) parts.push(word); word = ''; } else word += ch;
  }
  if (word) parts.push(word);
  return parts;
}

export function expandInset(css) {
  return String(css ?? '').replace(/(^|[;{\s])inset\s*:\s*([^;{}!]+?)\s*(!important)?\s*(?=[;}])/g, (whole, before, value, important) => {
    const v = splitValues(value);
    if (v.length < 1 || v.length > 4) return whole;
    const [top, right = top, bottom = top, left = right] = v;
    const end = important ? ' !important' : '';
    return `${before}top: ${top}${end}; right: ${right}${end}; bottom: ${bottom}${end}; left: ${left}${end}`;
  });
}

// The copy's styles sit one folder deeper (old/styles/), so the fonts and pictures they name are one more step up.
export function oneMoreStepUp(css) {
  return String(css ?? '').replace(/url\(\s*(['"]?)\.\.\//g, 'url($1../../');
}

// The old copy's code is one plain script (old/app.js), not modules: iOS 12 never started the app as modules (Starky,
// 2026-12-10, still a bare page). This is what the bundle starts from, read from ui/: the fixes first, then the app.
export function oldEntry(fixes) {
  return `import '${String(fixes || '../tools/old-safari-fixes.js')}';\nimport './app.js';\n`;
}

// Where a file of the site goes in the old copy, or null when it is not copied (only code and styles are).
export function oldPathOf(path) {
  const clean = String(path).replace(/\\/g, '/');
  if (!clean || clean.startsWith('old/') || clean.startsWith('/') || clean.includes('..')) return null;
  return /\.(m?js|css)$/.test(clean) ? `old/${clean}` : null;
}
