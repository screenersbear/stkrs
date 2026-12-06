// SEARCH MATCHES ON A CHARTREUSE BLOCK (Starky, 2026-12-05): inside the cards, the words he searched for sit on the
// highlighter, like a marker pen on paper. Matching works the way the search does (ui/logic/search.mjs): capitals and
// accents don't matter. Gives escaped HTML, so it can go straight into a card.
import { escapeHtml as esc } from './markdown.mjs';
import { wordsOf } from './search.mjs';

const foldChar = (ch) => ch.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// [[start, end], ...] in text: every place a word of the query shows up, overlaps joined, in order.
export function spansOf(text, query) {
  const raw = String(text ?? '');
  const words = wordsOf(query);
  if (!raw || !words.length) return [];
  let folded = '';
  const from = []; // from[i]: where in raw the i-th folded letter came from
  [...raw].reduce((at, ch) => {
    const f = foldChar(ch);
    folded += f;
    for (let k = 0; k < f.length; k += 1) from.push([at, at + ch.length]);
    return at + ch.length;
  }, 0);
  const found = [];
  for (const word of words) {
    for (let i = folded.indexOf(word); i !== -1; i = folded.indexOf(word, i + 1)) {
      found.push([from[i][0], from[i + word.length - 1][1]]);
    }
  }
  found.sort((a, b) => a[0] - b[0]);
  const joined = [];
  for (const [s, e] of found) {
    const last = joined[joined.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], e);
    else joined.push([s, e]);
  }
  return joined;
}

// The text, escaped, with each match in a <mark>.
export function marked(text, query) {
  const raw = String(text ?? '');
  let out = '';
  let at = 0;
  for (const [s, e] of spansOf(raw, query)) {
    out += `${esc(raw.slice(at, s))}<mark>${esc(raw.slice(s, e))}</mark>`;
    at = e;
  }
  return out + esc(raw.slice(at));
}
