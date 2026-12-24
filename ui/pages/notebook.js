// A PROJECT'S NOTEBOOK, ON THE PAGE (handoff item 9B; ui/logic/notebook.mjs draws it). On the Mac the list is a column
// at the left and the open page fills the right as a white sheet, docked there (ui/components/sheet.js). On the phone
// the list fills the screen and a page opens full screen, as any note does. Drawn again after every change: the list
// is redrawn, the page column is kept, so the page being written stays as it is.
// Typing space first (handoff 28): on the Mac the Pages list and the Stages column each hide with the small sidebar
// ring at their top; hidden, the same ring waits at that end of the page's top line. Kept per project on this device.
// ctx: { scraps (the ones to list), all (every note), project, open (the page shown now), mac, dock (a page opens in the right column: not in the Small
// window), onOpen(id), onNewPage() }
import { notebookHtml, sidebarsKey, pressedSidebar, sidebarsOf, stagesFit } from '../logic/notebook.mjs';
import { icon } from '../logic/icons.mjs';
import { ask } from '../components/ask.js';
import { toast } from '../components/toast.js';
import { newScrap } from '../logic/ids.mjs';
import { MOST_TITLE, withTitle } from '../logic/titles.mjs';

const root = document.documentElement;
// Its styles only dress an open page and a notebook (ui/styles/typing.css): they come when first needed, or a few
// seconds after the wall is up, so they never slow its start.
export function wearTyping() {
  if (document.getElementById('typing-css')) return;
  document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" id="typing-css" href="${window.stkrsOld ? 'old/' : ''}styles/typing.css">`);
}
addEventListener('load', () => setTimeout(wearTyping, 4000), { once: true });
const saved = (id) => { try { return localStorage.getItem(sidebarsKey(id)) ?? ''; } catch { return ''; } };
const showRing = (which, name) => `<button type="button" class="ring-btn side-show side-show-${which}" data-side="${which}" aria-label="Show ${name}" title="Show ${name}" hidden>${icon('sidebar')}</button>`;

// The sidebars as he left them; Stages hide too when the window has no room for them beside the writing. on: false
// (not a docked notebook) shows both.
export function showSidebars(id, on) {
  const hid = sidebarsOf(on ? saved(id) : '');
  const squeezed = on && !stagesFit(innerWidth, root.hasAttribute('data-side-hidden'), hid.pages);
  root.toggleAttribute('data-docked', on);
  root.toggleAttribute('data-pages-off', on && hid.pages);
  root.toggleAttribute('data-stages-off', on && (hid.stages || squeezed));
  document.querySelectorAll('.side-show').forEach((b) => { b.hidden = !root.hasAttribute(`data-${b.dataset.side}-off`); });
}

// A sidebar ring pressed: that sidebar hides, or comes back.
export function toggleSidebar(id, which) {
  const got = pressedSidebar(saved(id), which, { stages: !root.hasAttribute('data-stages-off') }, innerWidth, root.hasAttribute('data-side-hidden'));
  if (!got.room) return toast('No room for Stages here. Make the window wider, or hide the shelves.');
  try { localStorage.setItem(sidebarsKey(id), got.saved); } catch { /* only a convenience */ }
  showSidebars(id, true);
  return dispatchEvent(new Event('resize')); // the open page's boxes fit the new width
}

export function renderNotebook(el, ctx) {
  wearTyping();
  let book = el.querySelector(':scope > .notebook');
  if (!book) {
    el.innerHTML = `<div class="notebook"><div class="nb-side"></div><div class="nb-sheet">${showRing('pages', 'the pages')}${showRing('stages', 'the stages')}</div></div>`;
    book = el.querySelector(':scope > .notebook');
  }
  book.classList.toggle('mac', !!ctx.mac);
  book.classList.toggle('dock', !!ctx.dock);
  book.querySelector('.nb-side').innerHTML = notebookHtml(ctx.scraps, ctx.project.id, { open: ctx.open, mac: ctx.mac, dock: ctx.mac && ctx.dock, all: ctx.all });
  showSidebars(ctx.project.id, !!(ctx.mac && ctx.dock));
  el.onclick = (event) => {
    const side = event.target.closest('[data-side]');
    if (side) return toggleSidebar(ctx.project.id, side.dataset.side);
    if (!event.target.closest('.nb-side')) return undefined; // presses in the open page are the page's own
    if (event.target.closest('[data-new-page]')) return ctx.onNewPage();
    const hit = event.target.closest('[data-open]');
    return hit ? ctx.onOpen(hit.dataset.open) : undefined;
  };
  return book.querySelector('.nb-sheet');
}

// New page (the Mac's notebook): asks only for a title, then opens the empty page beside the list, ready to write.
// ctx: { from: 'mac', 'pc' or 'phone', save(scrap), open(id) }
export async function newPage(project, ctx) {
  const named = await ask({ title: 'New page', words: 'Only a title. It opens empty, ready to write.',
    field: { label: 'Title', placeholder: 'A title for the page', most: MOST_TITLE, oneLine: true }, yes: 'Start page', no: 'Not now' });
  if (!named.ok || !named.text) return;
  const date = new Date();
  const page = withTitle({ ...newScrap('', { date, from: ctx.from, kind: 'page' }), kind: 'page', project: project.id }, named.text, date.toISOString());
  try { await ctx.save(page); } catch (error) { toast(error.message, true); return; }
  ctx.open(page.id);
}
