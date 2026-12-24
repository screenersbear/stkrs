// SAVES THAT HAVE NOT LANDED (2026-12-24: words typed in an open note were gone when the engine was away). Each is held
// with the copy it started from (`base`, and its time, `from`: ui/pages/open-copy.js) until the store has taken it. Pure;
// ui/data/held-saves.js does the sending. A held list is { [id]: { scrap, from, base } }.
export const HELD_KEY = 'stkrs-held';

// The list with this version of the note to send. One still waiting keeps the copy it all started from.
export const holding = (held, scrap, from = '', base = null) => ({ ...held, [scrap.id]: { from, base, ...held[scrap.id], scrap } });

// After `sent` was taken: gone from the list, or, written in meanwhile, still to send, starting from `sent` (the store may
// have joined it with another device's version, which the words here do not have yet).
export function landed(held, sent) {
  const { [sent.id]: now, ...rest } = held;
  if (!now || now.scrap === sent) return rest;
  return { ...rest, [sent.id]: { scrap: now.scrap, from: sent.changed, base: sent } };
}
export const without = (held, id) => { const { [id]: gone, ...rest } = held; return rest; };

// The notes as he should see them: the held version in place of the kept one.
export function withHeld(scraps, held) {
  const ids = Object.keys(held);
  if (!ids.length) return scraps;
  return [...scraps.filter((s) => !held[s.id]), ...ids.map((id) => held[id].scrap)];
}

// Read back after a reload: {} for anything that is not such a list.
export function heldFrom(text) {
  try {
    const got = JSON.parse(String(text ?? ''));
    return Object.fromEntries(Object.entries(got ?? {}).filter(([id, one]) => one?.scrap?.id === id && typeof one.from === 'string'));
  } catch { return {}; }
}

export const NOT_YET = 'Not saved yet. STKRS keeps your words and tries again.';
export const heldLine = (held) => {
  const n = Object.keys(held).length;
  return n ? `Not saved yet: ${n} ${n === 1 ? 'note' : 'notes'}. STKRS keeps trying.` : '';
};
