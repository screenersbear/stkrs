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
  const back = keepFocus(el);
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
  back();
}

// Moving a box he is typing in (packing, drawing again) drops its focus, and the phone's keyboard with it: given back.
function keepFocus(el) {
  const box = el.contains(document.activeElement) ? document.activeElement : null;
  const at = box?.selectionStart != null ? [box.selectionStart, box.selectionEnd] : null;
  const id = box?.closest('[data-id]')?.dataset.id;
  return () => {
    // Its card was drawn again: the same card has the focus then, so the keyboard goes on from there.
    if (id && !box.isConnected && document.activeElement === document.body) el.querySelector(`[data-id="${CSS.escape(id)}"] .card-open`)?.focus({ preventScroll: true });
    if (!box?.isConnected || document.activeElement === box) return;
    box.focus({ preventScroll: true });
    if (at) box.setSelectionRange(...at);
  };
}

// Packs the cards again when the wall's width changed (a project's Stages column came in).
export function repackCards(el, phone) {
  const box = el.querySelector('.cards');
  if (box && box.style.getPropertyValue('--cols') !== String(columnsFor(box.clientWidth, phone))) packCards(el, phone);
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

const folds = {}; // the months of Earlier he opened or folded, until the page is loaded again

// ctx: { scraps (the ones this wall shows), all (every scrap), project (the one whose wall this is, or null), query,
//   shelf, archive, paired, phone, onOpen(id), onFilter(shelf), onPair(), onLog(id, update), onNewProject(), stageOf(project),
//   most, onMore() (how many a search draws, and Show more) }.
// Nothing on the wall is dragged (Starky, 2026-12-08: "let's leave the dragging altogether"): Move in a note does it.
export function renderWall(el, ctx) {
  const shown = ctx.query ? findIn(ctx.scraps, ctx.query) : ctx.scraps;
  // Drawn again (a sync, a font, his text size), the wall stays where he scrolled to (Starky, 2026-12-07: it kept
  // jumping back up to Pinned): while the cards are being packed the wall is briefly shorter, which pulled it up.
  const kept = el.scrollTop;
  const line = el.querySelector('.card-log'); // a card's open update line, kept into the new card
  const back = keepFocus(el);
  el.innerHTML = wallHtml(shown, { paired: ctx.paired, trouble: ctx.trouble, searching: !!ctx.query, shelf: ctx.shelf, query: ctx.query, every: ctx.scraps, all: ctx.all ?? ctx.scraps, archive: ctx.archive, project: ctx.project, stageOf: ctx.stageOf, most: ctx.most, folds, everyProject: el.everyProject });
  for (const month of el.querySelectorAll('.month')) month.addEventListener('toggle', () => { folds[month.dataset.month] = month.open; drawRoutes(el); });
  if (line) el.querySelector(`.card[data-id="${line.dataset.for}"]`)?.append(line);
  packCards(el, ctx.phone);
  back();
  el.scrollTop = kept;
  wireHold(el, ctx.hold);
  el.onclick = (event) => {
    if (el.justHeld) { el.justHeld = false; return undefined; } // the press that opened a card's options opens nothing else
    if (event.target.closest('[data-pair]')) return ctx.onPair();
    if (event.target.closest('[data-new-project]')) return ctx.onNewProject();
    if (event.target.closest('[data-found-more]')) return ctx.onMore();
    if (event.target.closest('[data-all-projects]')) { el.everyProject = !el.everyProject; return renderWall(el, ctx); }
    if (event.target.closest('.month > summary')) return undefined; // folds by itself
    const all = event.target.closest('[data-filter]');
    if (all) return ctx.onFilter(all.dataset.filter);
    const pin = event.target.closest('[data-pin]'); // pins or unpins without opening the note
    if (pin) return ctx.onPin(pin.dataset.pin);
    const grown = event.target.closest('.card-grown, .tag[data-open]'); // the folded corner, Where it started (26)
    if (grown) return ctx.onOpen(grown.dataset.open);
    // A page's ring plus opens "Add an update" on the card; presses inside that line stay there.
    const add = event.target.closest('[data-log-add]');
    if (add) return import('../components/card-log.js').then(({ openCardLog }) => openCardLog(add.closest('.card'), ctx.onLog)); // loaded on first use
    if (event.target.closest('.card-log')) return undefined;
    const card = event.target.closest('.card');
    return card ? ctx.onOpen(card.dataset.id) : undefined;
  };
}

// PRESS AND HOLD (Starky, 2026-12-16): a card or folder held still (or right-clicked on the Mac) is picked out and shows
// its options. Its code (ui/pages/wall-hold.js) loads on the first press on a card, so the wall starts as fast as
// before; that first press is handed on to it. `hold` (the options' ctx) is the newest one each time the wall is drawn.
function wireHold(el, hold) {
  el.holdCtx = hold;
  if (el.holdWired || !hold) return;
  el.holdWired = true;
  const kinds = [window.PointerEvent ? 'pointerdown' : 'touchstart', 'contextmenu'];
  const first = (event) => {
    if (!event.target.closest('.card[data-id]') || (event.button > 0 && event.type !== 'contextmenu')) return; // a right button's press: its menu event follows
    if (event.type === 'contextmenu') event.preventDefault(); // never the browser's menu, even before the code is in
    kinds.forEach((kind) => el.removeEventListener(kind, first));
    let released = false; // a quick tap is over before the code is in: then it is a tap, not the start of a hold
    ['pointerup', 'pointercancel', 'touchend', 'touchcancel'].forEach((kind) => el.addEventListener(kind, () => { released = true; }, { once: true }));
    import('./wall-hold.js').then((m) => m.wireHold(el, released && event.type !== 'contextmenu' ? null : event));
  };
  kinds.forEach((kind) => el.addEventListener(kind, first));
}
