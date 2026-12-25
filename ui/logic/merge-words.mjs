// TWO VERSIONS OF THE SAME WORDS, JOINED (2026-12-24: an update added on the phone and one on the Mac made two pages with
// one name, and ticking two things made two checklists). mine is the newer, theirs the older, base the words both
// started from, or null when they are not known. Line by line: what only one side changed is taken, what both added is
// kept one after the other, ticks count for themselves, and a page's updates are joined by their dates. Pure.
import { joinLog, splitLog } from './page-log.mjs';

const TICK = /^(\s*[-*]\s+\[)([ xX])(\].*)$/;
const bare = (line) => line.replace(TICK, '$1 $3');
const ticked = (line) => TICK.exec(line)?.[2].toLowerCase() === 'x';

const MOST_LOOKED = 4_000_000; // pairs of lines compared at most; more than that counts as one big change

// Where two lists of lines differ: [{ from, to, lines }], lines standing in for base's from up to to. Lines changed one
// for one are a change each, so ticking two neighbors on two devices is no clash.
function changesOf(base, side) {
  let start = 0;
  while (start < base.length && start < side.length && base[start] === side[start]) start += 1;
  let endB = base.length;
  let endS = side.length;
  while (endB > start && endS > start && base[endB - 1] === side[endS - 1]) { endB -= 1; endS -= 1; }
  const b = base.slice(start, endB);
  const s = side.slice(start, endS);
  if (b.length * s.length > MOST_LOOKED) return [{ from: start, to: endB, lines: s }];
  // same[i][j]: how many lines b from i and s from j on have in common, in order.
  const same = Array.from({ length: b.length + 1 }, () => new Uint16Array(s.length + 1));
  for (let i = b.length - 1; i >= 0; i -= 1) for (let j = s.length - 1; j >= 0; j -= 1) same[i][j] = b[i] === s[j] ? same[i + 1][j + 1] + 1 : Math.max(same[i + 1][j], same[i][j + 1]);
  const out = [];
  let i = 0;
  let j = 0;
  while (i < b.length || j < s.length) {
    if (i < b.length && j < s.length && b[i] === s[j]) { i += 1; j += 1; continue; }
    const change = { from: start + i, to: 0, lines: [] };
    while ((i < b.length || j < s.length) && !(i < b.length && j < s.length && b[i] === s[j])) {
      if (j >= s.length || (i < b.length && same[i + 1][j] >= same[i][j + 1])) i += 1; else { change.lines.push(s[j]); j += 1; }
    }
    change.to = start + i;
    const { from, to, lines } = change;
    out.push(...(lines.length === to - from ? lines.map((line, n) => ({ from: from + n, to: from + n + 1, lines: [line] })) : [change]));
  }
  return out;
}

// One line changed by both sides: the same change, or only a tick apart from it (his words with the tick of the side
// that changed it). undefined: they can't both stand.
function oneLine(was, a, b) {
  if (a === b) return a;
  if (bare(a) === bare(was)) return ticked(b) === ticked(was) ? b.replace(TICK, `$1${ticked(a) ? 'x' : ' '}$3`) : b;
  if (bare(b) === bare(was)) return ticked(a) === ticked(was) ? a.replace(TICK, `$1${ticked(b) ? 'x' : ' '}$3`) : a;
  return undefined;
}

// Both sides' changes to base, or null when they changed the same lines in different ways.
function threeWay(base, mine, theirs) {
  const all = [...changesOf(base, mine), ...changesOf(base, theirs)].sort((a, b) => a.from - b.from || a.to - b.to); // his first where they meet
  const out = [];
  let at = 0;
  let last = null;
  for (const change of all) {
    if (last && change.from < last.to) {
      const oneEach = [last, change].every((c) => c.from === last.from && c.to === last.from + 1 && c.lines.length === 1);
      const both = oneEach ? oneLine(base[last.from], last.lines[0], change.lines[0]) : undefined; // last is his: his sort first
      if (both === undefined) return null;
      out[out.length - 1] = both;
      continue;
    }
    if (last && change.from === change.to && last.from === last.to && change.from === last.from && change.lines.join('\n') === last.lines.join('\n')) continue; // both added the same
    out.push(...base.slice(at, change.from), ...change.lines);
    at = change.to;
    last = change;
  }
  return [...out, ...base.slice(at)];
}

// Without the words they started from: the same lines with other ticks (ticked by either), or one holding all of the
// other. null: neither.
function twoWay(mine, theirs) {
  const a = mine.split('\n');
  const b = theirs.split('\n');
  if (a.length === b.length && a.every((line, i) => bare(line) === bare(b[i]))) return a.map((line, i) => (ticked(b[i]) ? b[i] : line)).join('\n');
  return mine.includes(theirs.trim()) ? mine : null;
}

function joinWords(mine, theirs, base) {
  if (mine === theirs || theirs === base) return mine;
  if (mine === base) return theirs;
  if (base === null) return twoWay(mine, theirs);
  return threeWay(base.split('\n'), mine.split('\n'), theirs.split('\n'))?.join('\n') ?? null;
}

// What both have, what either added, and nothing either took away (known by base): lists of any things, by their key.
export function joinLists(mine, theirs, base, key = String) {
  const had = new Set((base ?? []).map(key));
  const [inMine, inTheirs] = [mine, theirs].map((list) => new Set(list.map(key)));
  return [...mine.filter((one) => inTheirs.has(key(one)) || !had.has(key(one))), ...theirs.filter((one) => !inMine.has(key(one)) && !had.has(key(one)))];
}

// The joined words, or null when they can't be (the older ones then go in a note of their own).
export function joinTexts(mine, theirs, base = null) {
  if (mine === theirs || theirs === base) return mine;
  if (mine === base) return theirs;
  const [a, b, c] = [mine, theirs, base ?? ''].map(splitLog);
  const words = joinWords(a.words, b.words, base === null ? null : c.words);
  if (words === null) return null;
  if (!a.entries.length && !b.entries.length) return words;
  return joinLog(words, joinLists(a.entries, b.entries, base === null ? null : c.entries, (e) => JSON.stringify(e)));
}
