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

export function addFlexGaps(css) {
  return String(css ?? '').replace(BLOCK, (whole, selector, decls) => {
    if (!/(?:^|;)\s*display\s*:\s*(?:inline-)?flex\b/.test(decls)) return whole;
    const gap = gapOf(decls);
    const column = /flex-direction\s*:\s*column/.test(decls);
    const size = gap && (column ? gap.row : gap.column);
    if (!size || /^0(px)?$/.test(size)) return whole;
    const side = column ? 'top' : 'left';
    const items = selector.split(',').map((s) => `${s.trim()} > * + *`).join(', ');
    return `${whole}\n${items} { margin-${side}: ${size}; }`;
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
