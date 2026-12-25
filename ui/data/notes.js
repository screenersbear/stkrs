// THE NOTES THE PAGE SHOWS, and every way to change one. state.scraps are the ones in use, state.bin the ones thrown
// away (ui/logic/bin.mjs). A change shows at once and is held until the store has it (ui/data/held-saves.js).
// render(): draws the page again. say(words): a line at the bottom.
import { makeHeldSaves } from './held-saves.js';
import { binned, putBack, sortBin, timeUp } from '../logic/bin.mjs';
import { placed } from '../components/stage-here.js';
import { learnFrom } from '../logic/sort.mjs';

export function makeNotes(state, { store, render, say }) {
  const put = (scraps) => { const { live, bin } = sortBin(scraps); state.scraps = live; state.bin = bin; };
  const all = () => [...state.scraps, ...state.bin];
  const find = (id) => all().find((s) => s.id === id) ?? null;
  const show = (scrap, quiet) => { put([...all().filter((s) => s.id !== scrap.id), scrap]); if (!quiet) render(); return scrap; };
  const held = makeHeldSaves({ save: (s, from, base) => store.save(s, from, base), onLanded: () => { say('Saved now.'); notes.load().then(render); } });

  const notes = {
    get: (id) => state.scraps.find((s) => s.id === id) ?? null,
    all: () => state.scraps,
    bin: () => state.bin,
    store: () => store,
    get from() { return document.documentElement.dataset.from; }, // 'phone', 'mac' or 'pc'
    now: () => new Date(),
    line: () => held.line() || store.status(),
    async load() { put(held.over(await store.list())); learnFrom(state.scraps); },
    // quiet: kept without drawing again (a log update's words, as he leaves the box). from, base: the copy an open note
    // started from (ui/pages/open-copy.js); otherwise the copy the page knows, so a newer one is never written over.
    async save(scrap, { quiet = false, from = '', base = null } = {}) {
      const was = find(scrap.id);
      const next = placed(scrap, was, state.scraps);
      if (!was) return show(await store.save(next), quiet); // a new one: the box keeps its words if this fails
      show(next, quiet);
      if (next.sortedBy === 'you' && next.shelf !== was.shelf) learnFrom(state.scraps); // he moved it: the rules learn its words
      const saved = await held.save(next, from || was.changed, from ? base : was);
      return find(next.id) === next ? show(saved, true) : saved;
    },
    // Thrown away: into the Bin.
    async remove(id) {
      const scrap = notes.get(id);
      if (scrap) await notes.save(binned(scrap, notes.now().toISOString()));
    },
    // Gone for good, now: a page or project just made and not wanted, or the Bin's time is up.
    async erase(id) {
      held.drop(id);
      put(all().filter((s) => s.id !== id));
      await store.remove(id);
      render();
    },
    // Undo for something just made: gone if he wrote nothing in it since, else in the Bin.
    unmake: (made) => (notes.get(made.id)?.changed === made.changed ? notes.erase(made.id) : notes.remove(made.id)),
    // Undo for a delete: was are the scraps as they were before, wrote those it saved, by id.
    async restore(was, wrote = {}) {
      for (const one of was) await notes.save(putBack(one, wrote[one.id] ?? null, find(one.id), notes.now().toISOString()), { quiet: true });
      render();
    },
    async clearOld() { for (const s of timeUp(state.bin, Date.now())) await notes.erase(s.id).catch(() => {}); },
  };
  return notes;
}
