// TWO COPIES OF ONE SCRAP (the phone and the Mac both changed it before they met). The newer change wins. When the two
// have different words, the older words are not lost: they come back as a new scrap of their own, marked as the other
// copy, so nothing he wrote ever disappears.

const otherCopy = (scrap, id) => ({ ...scrap, id, pinned: false, text: `${scrap.text}\n\n(The other copy, kept when this scrap changed on two devices at once.)` });

// local, remote: the two copies (either may be null). makeId: () => a fresh id for the kept copy. Gives
// { keep, extra }: the scrap to keep, and the extra scrap to add (or null).
export function mergeCopies(local, remote, makeId) {
  if (!local) return { keep: remote ?? null, extra: null };
  if (!remote) return { keep: local, extra: null };
  const newer = local.changed >= remote.changed ? local : remote;
  const older = newer === local ? remote : local;
  if (older.text === newer.text || !older.text.trim()) return { keep: newer, extra: null };
  return { keep: newer, extra: otherCopy(older, makeId()) };
}

// A SAVE FROM A NOTE THAT WAS OPEN. mine: what is being saved. stored: the note as kept now (null: none). from: the
// `changed` time of the copy his writing started from ('' when not known). When another device's version came in since,
// his save stands and that version comes back as the other copy. Gives { keep, extra } like mergeCopies.
export function joinSave(mine, stored, from, makeId) {
  const came = !!from && !!stored && stored.changed !== from && stored.changed !== mine.changed;
  if (!came || !stored.text.trim() || stored.text === mine.text) return { keep: mine, extra: null };
  return { keep: mine, extra: otherCopy(stored, makeId()) };
}

// ONE NOTE FOUND IN TWO FILES (or more). copies: each file's scrap. Gives { keep, extras }: the newest, and a scrap of
// its own for each older copy with words the newest doesn't have (one that only has fewer of the same words needs none).
export function oneOfTwo(copies, makeId) {
  const [keep = null, ...older] = [...copies].sort((a, b) => (a.changed < b.changed ? 1 : a.changed > b.changed ? -1 : 0));
  const extras = older.filter((one) => !keep.text.includes(one.text.trim())).map((one) => otherCopy(one, makeId()));
  return { keep, extras };
}
