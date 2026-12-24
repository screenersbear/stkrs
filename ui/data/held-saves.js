// Sends an open note's saves, and holds each one, in the page's own storage too, until the store has taken it
// (ui/logic/held.mjs). One that fails is tried again every few seconds, and after a reload.
// save(scrap, from, base) -> the scrap as kept. onLanded(): run after one that had failed is in.
import { HELD_KEY, heldFrom, heldLine, holding, landed, NOT_YET, withHeld, without } from '../logic/held.mjs';

const AGAIN = 3000; // ms before a failed save is tried again

export function makeHeldSaves({ save, onLanded = () => {} }) {
  let held = {};
  const keep = (next) => {
    held = next;
    try { if (heldLine(held)) localStorage.setItem(HELD_KEY, JSON.stringify(held)); else localStorage.removeItem(HELD_KEY); } catch { /* a private window, or full: held while the page is open */ }
  };
  try { held = heldFrom(localStorage.getItem(HELD_KEY)); } catch { /* a private window */ }
  const failed = new Set();
  const lines = new Map(); // id -> its saves, one after another, so a note never clashes with itself
  let timer = null;

  function send(id) {
    const run = (lines.get(id) ?? Promise.resolve()).then(async () => {
      const one = held[id];
      if (!one) return null; // it went with the one before
      try {
        const saved = await save(one.scrap, one.from, one.base);
        keep(landed(held, one.scrap));
        failed.delete(id);
        return saved;
      } catch {
        failed.add(id);
        later();
        return undefined;
      }
    });
    lines.set(id, run);
    return run;
  }
  function later() {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const ids = Object.keys(held);
      const got = await Promise.all(ids.map(send));
      if (got.some(Boolean)) onLanded();
    }, AGAIN);
  }
  if (heldLine(held)) later();

  return {
    async save(scrap, from, base) {
      keep(holding(held, scrap, from, base));
      const saved = await send(scrap.id);
      if (saved === undefined) throw new Error(NOT_YET);
      return saved ?? scrap;
    },
    drop: (id) => { if (held[id]) keep(without(held, id)); },
    over: (scraps) => withHeld(scraps, held),
    line: () => (failed.size ? heldLine(held) : ''),
  };
}
