// TWO COPIES OF ONE NOTE (the phone and the Mac both changed it before they met), joined into one piece by piece
// (2026-12-24: only the words were looked at, so a new stage on one side was gone when the other renamed one). What only
// one side changed is taken; where both changed the same thing the newer wins. Words that can't be joined
// (ui/logic/merge-words.mjs) are not lost: the older ones come back as a note of their own, called "… (other copy)".
import { joinLists, joinTexts } from './merge-words.mjs';
import { MOST_TITLE } from './titles.mjs';
import { shownTitle } from './words.mjs';

const MARK = ' (other copy)';
const otherCopy = (scrap, id) => ({ ...scrap, id, pinned: false, title: `${(shownTitle(scrap) || 'A note').slice(0, MOST_TITLE - MARK.length)}${MARK}` });

const LISTS = ['files', 'became', 'becamePages'];
const PAIRS = [['shelf', 'sortedBy'], ['kind', 'kindBy'], ['cameFrom', 'cameAs'], ['startedFrom', 'startedName']]; // two fields that say one thing
const OWN = new Set(['id', 'made', 'changed', 'text', 'captions', 'stages', ...LISTS, ...PAIRS.flat()]); // settled in their own way
const later = (at) => new Date(Date.parse(at) + 1).toISOString();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function joinStages(mine, theirs, base) {
  const nameIn = (list, start) => list.find((s) => s.start === start)?.name;
  return joinLists(mine, theirs, base, (s) => s.start).map((s) => {
    const other = nameIn(theirs, s.start);
    return other !== undefined && base && nameIn(base, s.start) === s.name ? { ...s, name: other } : s; // renamed over there
  }).sort((a, b) => (a.start < b.start ? -1 : 1));
}

// newer with everything only the older one changed since base (null: not known, then only what adds). Its words are
// newer's when the two can't be joined: { joined, lost }.
function join(newer, older, base) {
  const out = { ...newer };
  const take = (keys) => {
    const pick = (s) => keys.map((k) => s[k]);
    if (base && same(pick(newer), pick(base))) for (const k of keys) out[k] = older[k];
  };
  for (const key of Object.keys({ ...older, ...newer })) if (!OWN.has(key)) take([key]);
  PAIRS.forEach(take);
  for (const key of LISTS) if (newer[key] && older[key]) out[key] = joinLists(newer[key], older[key], base?.[key]);
  if (newer.stages && older.stages) out.stages = joinStages(newer.stages, older.stages, base?.stages);
  if (newer.captions && older.captions) {
    const names = joinLists(Object.keys(newer.captions), Object.keys(older.captions), base && Object.keys(base.captions));
    out.captions = Object.fromEntries(names.map((name) => {
      const [a, b, c] = [newer, older, base].map((s) => s?.captions[name]);
      return [name, a === undefined || (base && a === c && b !== undefined) ? b : a];
    }));
  }
  const text = joinTexts(newer.text, older.text, base ? base.text : null);
  out.text = text ?? newer.text;
  // Thrown away on one side while the other wrote in it: it stays.
  const [gone, kept] = newer.binned ? [newer, older] : [older, newer];
  if (base && !base.binned && gone.binned && !kept.binned && kept.text !== base.text) out.binned = '';
  if (same(out, newer)) return { joined: newer, lost: text === null };
  return { joined: { ...out, changed: later(newer.changed) }, lost: text === null }; // newer than both, so it goes everywhere
}

// local, remote: the two copies (either may be null). makeId: () => a fresh id for the kept copy. base: the version both
// started from, when it is known. Gives { keep, extra }: the scrap to keep, and the extra scrap to add (or null).
export function mergeCopies(local, remote, makeId, base = null) {
  if (!local) return { keep: remote ?? null, extra: null };
  if (!remote) return { keep: local, extra: null };
  const newer = local.changed >= remote.changed ? local : remote;
  const older = newer === local ? remote : local;
  const { joined, lost } = join(newer, older, base);
  return { keep: joined, extra: lost && older.text.trim() ? otherCopy(older, makeId()) : null };
}

// A SAVE FROM A NOTE THAT WAS OPEN. mine: what is being saved. stored: the note as kept now (null: none). from: the
// `changed` time of the copy his writing started from ('' when not known), base: that copy, when it is known. When
// another device's version came in since, the two are joined, his winning. Gives { keep, extra } like mergeCopies.
export function joinSave(mine, stored, from, makeId, base = null) {
  const came = !!from && !!stored && stored.changed !== from && stored.changed !== mine.changed;
  if (!came) return { keep: mine, extra: null };
  const his = mine.changed >= stored.changed ? mine : { ...mine, changed: later(stored.changed) }; // another device's clock may run ahead
  return mergeCopies(his, stored, makeId, base?.changed === from ? base : null);
}

// ONE NOTE FOUND IN TWO FILES (or more). copies: each file's scrap. Gives { keep, extras }: the newest, and a scrap of
// its own for each older copy with words the newest doesn't have (one that only has fewer of the same words needs none).
export function oneOfTwo(copies, makeId) {
  const [keep = null, ...older] = [...copies].sort((a, b) => (a.changed < b.changed ? 1 : a.changed > b.changed ? -1 : 0));
  const extras = older.filter((one) => !keep.text.includes(one.text.trim())).map((one) => otherCopy(one, makeId()));
  return { keep, extras };
}
