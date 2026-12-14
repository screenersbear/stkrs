// A PROJECT'S NOTEBOOK, ON THE PAGE (handoff item 9B; ui/logic/notebook.mjs draws it). On the Mac the list is a column
// at the left and the open page fills the right as a white sheet, docked there (ui/components/sheet.js). On the phone
// the list fills the screen and a page opens full screen, as any note does. Drawn again after every change: the list
// is redrawn, the page column is kept, so the page being written stays as it is.
// ctx: { scraps, project, open (the page shown now), mac, dock (a page opens in the right column: not in the Small
// window), onOpen(id), onNewPage() }
import { notebookHtml } from '../logic/notebook.mjs';

export function renderNotebook(el, ctx) {
  let book = el.querySelector(':scope > .notebook');
  if (!book) {
    el.innerHTML = '<div class="notebook"><div class="nb-side"></div><div class="nb-sheet"></div></div>';
    book = el.querySelector(':scope > .notebook');
  }
  book.classList.toggle('mac', !!ctx.mac);
  book.classList.toggle('dock', !!ctx.dock);
  book.querySelector('.nb-side').innerHTML = notebookHtml(ctx.scraps, ctx.project.id, { open: ctx.open, mac: ctx.mac });
  el.onclick = (event) => {
    if (!event.target.closest('.nb-side')) return undefined; // presses in the open page are the page's own
    if (event.target.closest('[data-new-page]')) return ctx.onNewPage();
    const hit = event.target.closest('[data-open]');
    return hit ? ctx.onOpen(hit.dataset.open) : undefined;
  };
  return book.querySelector('.nb-sheet');
}
