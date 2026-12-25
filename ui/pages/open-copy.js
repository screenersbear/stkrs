// THE COPY AN OPEN NOTE STARTED FROM. A note can stay open for days while another device changes it. Every save from the
// open note says which version it started from, so a newer one that synced in is never written over (ui/logic/merge.mjs),
// and a note nobody is typing in takes the newer one in.
// ctx: as in scrap.js. Gives the same ctx, whose save says where this note's writing started, with stale(): the newer
// version kept now, or null; and took(scrap): the open note shows that version from here on.
export function fromCopy(ctx, id) {
  let base = ctx.get(id);
  return {
    ...ctx,
    async save(scrap, how = {}) {
      const mine = scrap.id === id;
      if (!mine) return ctx.save(scrap, how);
      const start = base;
      base = scrap; // the next save goes on from this one, also while this one is held (ui/data/held-saves.js)
      return ctx.save(scrap, { ...how, from: start?.changed ?? '', base: start });
    },
    stale() { const kept = ctx.get(id); return kept && kept.changed !== base?.changed ? kept : null; },
    took(scrap) { base = scrap; },
  };
}

// True while something in the open note has his cursor in this window, so drawing it again would get in his way.
export const inUse = (el, doc = document) => doc.hasFocus() && !!doc.activeElement?.closest?.('input, textarea, [contenteditable], page-words') && el.contains(doc.activeElement);

// Lets the open note take a newer version in when the page looks again (ui/app.js reload): not while he is typing in it.
export function takesNewer(sheet, ctx, { typing, show }) {
  sheet.newer = () => {
    const kept = ctx.stale();
    if (!kept || typing() || inUse(sheet.el)) return;
    ctx.took(kept);
    show(kept);
  };
}
