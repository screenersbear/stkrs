// A PROJECT'S NOTEBOOK (handoff item 9B, mockups 04 and 08 of 2026-12-08; Starky: "when I have longer writing, I did
// like the notebooks of one note"). Inside a project a switch shows its Wall or its Notebook. The notebook lists the
// project's pages (notes grown with Grow), most recently changed first, each with "38 words · 2 updates · 7 Dec", then
// "Stickers · not pages yet": its other notes as one-line rows. Files stay as they are. Pure; the HTML is below and
// ui/pages/notebook.js puts it on the page.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { onWall } from './scrap-format.mjs';
import { shownTitle } from './words.mjs';
import { updateCount, wordsOfPage } from './page-log.mjs';
import { byNewest } from './wall-sections.mjs';
import { shortDate } from './row-html.mjs';
import { projectWallOf } from './projects.mjs';

export const VIEWS = Object.freeze(['wall', 'notebook']);
const wordCount = (text) => (String(text).match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length;
const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

// The project's pages and its other loose notes, each most recently changed first, pinned pages first (handoff 22: the
// page a project was made from is pinned, so it heads the list). The row a page left when it became its own project
// stays among the pages, where that page was.
export function notebookOf(scraps, id) {
  const live = projectWallOf(scraps, id).filter(onWall).sort(byNewest);
  const pages = live.filter((s) => s.kind === 'page' || s.nowProject);
  return { pinned: pages.filter((s) => s.pinned), pages: pages.filter((s) => !s.pinned), stickers: live.filter((s) => s.kind !== 'page' && !s.nowProject) };
}

// "38 words · 2 updates · 7 Dec" (no updates, no update count; no date, no date).
export function pageMeta(page) {
  const updates = updateCount(page?.text);
  const day = shortDate(page);
  return [plural(wordCount(wordsOfPage(page?.text)), 'word'), updates ? plural(updates, 'update') : '', day].filter(Boolean).join(' · ');
}

// Room for a page beside the list (2026-12-20: on half his PC screen it was a sliver). width: the window's; sideHidden:
// the shelves folded to their spine. Narrower than DOCK_ROOM, a page opens over the window instead.
export const DOCK_ROOM = 700;
export function dockFits(width, sideHidden = false) {
  const w = Number(width) || 0;
  return (w <= 900 ? w : w - (sideHidden ? 46 : 390) - 340) >= DOCK_ROOM;
}

// The view he left a project in, read from where the page keeps it per device ('wall' unless it is 'notebook').
export const viewKey = (id) => `stkrs-project-view-${id}`;
export const viewOf = (saved) => (saved === 'notebook' ? 'notebook' : 'wall');

// The two-word switch: the open one on chartreuse. log: a third, Log, for the project's log (the phone, Starky,
// 2026-12-12: a tab at the top, so he never scrolls all the way down to it); view 'log' is it open.
const SWITCH_NAMES = { wall: 'Wall', notebook: 'Notebook', log: 'Stages' }; // the phone's third tab (handoff 10)
export function viewSwitchHtml(view, { log = false } = {}) {
  const on = log && view === 'log' ? 'log' : viewOf(view);
  const one = (v) => `<button type="button" class="nb-tab" data-nb="${v}" aria-pressed="${v === on}">${SWITCH_NAMES[v]}</button>`;
  return `<div class="nb-switch" role="group" aria-label="Show the project as">${[...VIEWS, ...(log ? ['log'] : [])].map(one).join('')}</div>`;
}

// The list: (on the Mac) a New page row on top, the pages, then the stickers. open: the page shown beside it now.
export function notebookHtml(scraps, id, { open, mac = false } = {}) {
  const { pinned, pages, stickers } = notebookOf(scraps, id);
  const title = (s) => esc(shownTitle({ ...s, text: wordsOfPage(s.text) }) || 'Empty page'); // a page's writing, never its log
  const link = (s) => `<li><button type="button" class="nb-sticker nb-link" data-open="${esc(s.id)}"><span>${title(s)}</span><span class="nb-meta">Open</span></button></li>`;
  const page = (s) => (s.nowProject ? link(s) : `<li><button type="button" class="nb-page${s.id === open ? ' open' : ''}" data-open="${esc(s.id)}"${s.id === open ? ' aria-current="true"' : ''}><b>${title(s)}</b><span class="nb-meta">${esc(pageMeta(s))}</span></button></li>`);
  const sticker = (s) => `<li><button type="button" class="nb-sticker" data-open="${esc(s.id)}"><span>${title(s)}</span><span class="nb-meta">${esc(shortDate(s))}</span></button></li>`;
  const add = mac ? `<button type="button" class="nb-new" data-new-page><span class="ring-btn" aria-hidden="true">${icon('add')}</span><span>New page</span></button>` : '';
  const start = mac ? 'Press New page to start one' : 'Type above to start one';
  const list = (some) => `<ul class="nb-list">${some.map(page).join('')}</ul>`;
  const pinnedPart = pinned.length ? `<h3 class="sh">Pinned</h3>${list(pinned)}` : '';
  const pagesPart = pages.length ? `<h3 class="sh">Pages</h3>${list(pages)}` : pinned.length ? '' : `<h3 class="sh">Pages</h3><p class="nb-empty">No pages yet. ${start}, or open a sticker and press Page.</p>`;
  const stickersPart = stickers.length ? `<h3 class="sh">Stickers · not pages yet</h3><ul class="nb-list">${stickers.map(sticker).join('')}</ul>` : '';
  return `<nav class="nb-index" aria-label="The project's pages">${startedHtml(scraps?.find((p) => p.id === id), scraps)}${add}${pinnedPart}${pagesPart}${stickersPart}</nav>`;
}

// Where it started (handoff 26): a project made from a note links back to it; the note links on.
const byId = (scraps, id) => (id ? (scraps ?? []).find((s) => s.id === id) : undefined);
export function startedOf(project, scraps) {
  if (!project?.startedFrom) return null;
  const note = byId(scraps, project.startedFrom);
  return { id: project.startedFrom, name: note ? shownTitle({ ...note, text: wordsOfPage(note.text) }) || 'Empty page' : project.startedName || 'a note', link: !!note && onWall(note) };
}
export function startedHtml(project, scraps) {
  const s = startedOf(project, scraps);
  return s ? `<p class="started"><span class="sh">Where it started</span>${s.link ? `<button type="button" class="b-link" data-open="${esc(s.id)}">${esc(s.name)}</button>` : `<span>${esc(s.name)}</span>`}</p>` : '';
}
export function becameProjectOf(note, scraps) {
  const p = byId(scraps, note?.becameProject);
  return p?.kind === 'project' ? p : null;
}
export function becameProjectHtml(note, scraps) {
  const p = becameProjectOf(note, scraps);
  return p ? `<p class="became-project"><span class="sh">Became a project</span><button type="button" class="b-link" data-act="to-project">${esc(p.title || 'A project')}</button></p>` : '';
}
