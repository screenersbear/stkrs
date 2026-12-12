// The wall: the rings (with the shelves and the halftone under them on the Mac) and the notes as cards, packed into
// columns the way Keep does it (each card goes in the shortest column). A press anywhere on a card opens it (a
// checklist is ticked there, not on the wall); a ring or a shelf shows only its cards, and pressing it again shows them all.
import { wallHtml } from '../logic/wall-html.mjs';
import { halftoneHtml, ringsHtml, shelfRowsHtml } from '../logic/rings.mjs';
import { logoHtml } from '../logic/logo.mjs';
import { columnsFor, shortestColumn } from '../logic/card-html.mjs';
import { findIn } from '../logic/search.mjs';
import { fitTitle } from './fit-type.js';
import { drawRoutes } from './wall-routes.js';

// Puts each group's cards into columns, shortest column first. Runs again when the window changes width.
export function packCards(el, phone) {
  for (const box of el.querySelectorAll('.cards')) {
    const cards = box.order ?? [...box.querySelectorAll('.card')];
    const count = columnsFor(box.clientWidth, phone);
    box.style.setProperty('--cols', count);
    const cols = Array.from({ length: count }, () => {
      const col = document.createElement('div');
      col.className = 'card-col';
      return col;
    });
    box.replaceChildren(...cols);
    for (const card of cards) {
      cols[shortestColumn(cols.map((c) => c.offsetHeight))].append(card);
      fitTitle(card); // in its column, so it is measured at its real width
    }
    box.order = cards; // the order he sees, kept for the next packing
  }
  drawRoutes(el); // the dotted lines from notes to the pages that grew from them
}

// ctx: { scraps, shelf, small, onFilter(shelf) }. small: the phone's one row of rings, no shelf list. The Mac and iPad
// show the logo (icon D) at the top in place of the rings (Starky, 2026-12-12); the shelf list picks a shelf there, and
// a window too narrow for it is small, so it gets the row of rings.
export function renderSide(el, ctx) {
  el.innerHTML = ctx.small ? ringsHtml(ctx.scraps, { phone: true, on: ctx.shelf })
    : `${logoHtml()}<div class="side-shelves"><h3 class="sh">Shelves</h3>${shelfRowsHtml(ctx.scraps, { on: ctx.shelf })}</div>${halftoneHtml(ctx.scraps)}`;
  el.onclick = (event) => {
    const pick = event.target.closest('[data-filter]');
    return pick ? ctx.onFilter(pick.dataset.filter === ctx.shelf ? '' : pick.dataset.filter) : undefined;
  };
}

// ctx: { scraps (the ones this wall shows), all (every scrap), project (the one whose wall this is, or null), query,
//   shelf, archive, paired, phone, onOpen(id), onFilter(shelf), onPair(), onLog(id, update), onNewProject() }.
// Nothing on the wall is dragged (Starky, 2026-12-08: "let's leave the dragging altogether"): Move in a note does it.
export function renderWall(el, ctx) {
  const shown = ctx.query ? findIn(ctx.scraps, ctx.query) : ctx.scraps;
  // Drawn again (a sync, a font, his text size), the wall stays where he scrolled to (Starky, 2026-12-07: it kept
  // jumping back up to Pinned): while the cards are being packed the wall is briefly shorter, which pulled it up.
  const kept = el.scrollTop;
  el.innerHTML = wallHtml(shown, { paired: ctx.paired, searching: !!ctx.query, shelf: ctx.shelf, query: ctx.query, every: ctx.scraps, all: ctx.all ?? ctx.scraps, archive: ctx.archive, project: ctx.project });
  packCards(el, ctx.phone);
  el.scrollTop = kept;
  el.onclick = (event) => {
    if (event.target.closest('[data-pair]')) return ctx.onPair();
    if (event.target.closest('[data-new-project]')) return ctx.onNewProject();
    const all = event.target.closest('[data-filter]');
    if (all) return ctx.onFilter(all.dataset.filter);
    const pin = event.target.closest('[data-pin]'); // pins or unpins without opening the note
    if (pin) return ctx.onPin(pin.dataset.pin);
    const grown = event.target.closest('.card-grown'); // the folded corner opens the page the note grew
    if (grown) return ctx.onOpen(grown.dataset.open);
    // A page's ring plus opens "Add an update" on the card; presses inside that line stay there.
    const add = event.target.closest('[data-log-add]');
    if (add) return import('../components/card-log.js').then(({ openCardLog }) => openCardLog(add.closest('.card'), ctx.onLog)); // loaded on first use
    if (event.target.closest('.card-log')) return undefined;
    const card = event.target.closest('.card');
    return card ? ctx.onOpen(card.dataset.id) : undefined;
  };
}
