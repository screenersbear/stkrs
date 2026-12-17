// :has() FOR OLDER SAFARI (Starky, 2026-12-17: "look over the iPad version ... with all the new changes"). Many newer
// styles pick a box by what is inside it (`.card:has(.card-log-add)`, a page's columns, the halftone). Safari 12 (his
// iPad mini 3, iOS 12) cannot read :has(), so it drops the whole rule. In the copy for it (old/), each `:has(...)`
// becomes a plain class (`.has-1`), and a few lines of code (tools/old-safari-fixes.js) put that class on every box
// that holds what the :has() asked for. These are the pure steps; today's browsers never load the copy.

// The text inside the brackets that open at `open` (the index of the "("), and the index just after its ")".
export function bracketed(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === '(') depth += 1;
    if (text[i] === ')') {
      depth -= 1;
      if (depth === 0) return { inside: text.slice(open + 1, i), end: i + 1 };
    }
  }
  return null;
}

// Splits on commas that are not inside brackets.
export function topLevelParts(text) {
  const parts = [];
  let depth = 0;
  let word = '';
  for (const ch of String(text ?? '')) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    if (ch === ',' && depth === 0) { parts.push(word.trim()); word = ''; } else word += ch;
  }
  if (word.trim()) parts.push(word.trim());
  return parts;
}

// The box a :has() at index `at` belongs to: the compound selector around it (`.sheet-body` in
// `.sheet .sheet-body:not(:has(> .x))`), without its :not() and :has() parts or classes already lowered, so every such
// box is looked at. Brackets ( ) and [ ] are stepped over whole.
const OPEN = '([';
const CLOSE = ')]';
const GAP = /[\s>+~,]/;
export function subjectAt(selector, at) {
  let start = at;
  let depth = 0;
  while (start > 0) {
    const ch = selector[start - 1];
    if (CLOSE.includes(ch)) depth += 1;
    if (OPEN.includes(ch)) depth = Math.max(0, depth - 1); // an opening with nothing to close: the :not( holding it
    if (depth === 0 && GAP.test(ch)) break;
    start -= 1;
  }
  let compound = '';
  for (let i = start, depth2 = 0; i < selector.length; i += 1) {
    const ch = selector[i];
    if (depth2 === 0 && GAP.test(ch)) break;
    if (OPEN.includes(ch)) depth2 += 1;
    if (CLOSE.includes(ch)) depth2 -= 1;
    if (depth2 < 0) break;
    compound += ch;
  }
  const plain = compound.replace(/:(not|has)\(/g, '\u0000');
  let out = '';
  for (let i = 0, skip = 0; i < plain.length; i += 1) {
    const ch = plain[i];
    if (ch === '\u0000') { skip += 1; continue; }
    if (skip > 0) {
      if (OPEN.includes(ch)) skip += 1;
      if (CLOSE.includes(ch)) skip -= 1;
      continue;
    }
    out += ch;
  }
  return out.replace(/\.has-\d+/g, '') || '*';
}

// What one :has() asks, as selectors a box can look for inside itself: `> .x` is `:scope > .x`, `.x` is `:scope .x`.
// A :has() that looks at the boxes after this one (`+`, `~`) cannot be asked that way and gives nothing.
export function scopedOf(arg) {
  const out = [];
  for (const part of topLevelParts(arg)) {
    if (!part || /^[+~]/.test(part)) continue;
    out.push(`:scope ${part}`);
  }
  return out;
}

// One selector with each :has(...) changed to a class. rules: the list so far ({ cls, subject, arg }); the same box and
// the same question share a class. Gives the new selector; adds to rules.
export function lowerSelector(selector, rules) {
  let text = String(selector ?? '');
  for (let at = text.indexOf(':has('); at >= 0; at = text.indexOf(':has(')) {
    const b = bracketed(text, at + 4);
    if (!b) break;
    const subject = subjectAt(text, at);
    const arg = b.inside.trim();
    let rule = rules.find((r) => r.subject === subject && r.arg === arg);
    if (!rule) {
      rule = { cls: `has-${rules.length + 1}`, subject, arg };
      rules.push(rule);
    }
    text = `${text.slice(0, at)}.${rule.cls}${text.slice(b.end)}`;
  }
  return text;
}

// Every rule of a style sheet: selectors with :has() are lowered. rules collects the classes across sheets.
export function lowerHas(css, rules = []) {
  const text = String(css ?? '').replace(/([^{}]+)\{/g, (whole, selector) => (selector.includes(':has(') ? `${lowerSelector(selector, rules)}{` : whole));
  return { css: text, rules };
}

// Whether a box holds what a rule asks for. box: anything with querySelector (the page's element).
export function boxHas(box, rule) {
  return scopedOf(rule.arg).some((sel) => {
    try {
      return !!box.querySelector(sel);
    } catch {
      return false;
    }
  });
}
