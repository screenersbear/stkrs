// A PROJECT'S NOTEBOOK (handoff item 9B, mockups 04 and 08 of 2026-12-08; Starky: "when I have longer writing, I did
// like the notebooks of one note"). Inside a project a switch shows its Wall or its Notebook. The notebook lists the
// project's pages (notes grown with Grow), most recently changed first, each with "38 words · 2 updates · 7 Dec", then
// "Stickers · not pages yet": its other notes as one-line rows. Files stay as they are. Pure; the HTML is below and
// ui/pages/notebook.js puts it on the page.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { onWall } from './scrap-format.mjs';
import { rowName } from './words.mjs';
import { updateCount, wordsOfPage } from './page-log.mjs';
import { byNewest } from './wall-sections.mjs';
import { shortDate } from './row-html.mjs';
import { nameOf, projectWallOf, subProjectsOf } from './projects.mjs';
import { tagHtml } from './stage-html.mjs';
import { dayOf } from './stages.mjs';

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

// Room for a page beside the list (2026-12-20: on half his PC screen it was a sliver; handoff 28: the writing first).
// The writing needs WRITING_ROOM; the Pages list (unless hidden) and the gaps take the rest. Too narrow for Stages as
// well, Stages hide first (stagesFit); too narrow even then, a page opens over the window. sideHidden: the shelves
// folded to their spine. A window of 900 or less has no shelves or Stages column beside it.
export const WRITING_ROOM = 420;
export const PAGES_ROOM = 204;
export const STAGES_ROOM = 226;
const writingRoom = (width, sideHidden, pagesHidden) => {
  const w = Number(width) || 0;
  return (w <= 900 ? w : w - (sideHidden ? 46 : 390)) - (pagesHidden ? 0 : PAGES_ROOM) - 60;
};
export const dockFits = (width, sideHidden = false, pagesHidden = false) => writingRoom(width, sideHidden, pagesHidden) >= WRITING_ROOM;
export const stagesFit = (width, sideHidden = false, pagesHidden = false) => Number(width) > 900 && writingRoom(width, sideHidden, pagesHidden) - STAGES_ROOM >= WRITING_ROOM;

// Which of a project's sidebars he hid (handoff 28), kept per project: 'pages', 'stages', both or neither.
export const sidebarsKey = (id) => `stkrs-sidebars-${id}`;
export const sidebarsOf = (saved) => ({ pages: /\bpages\b/.test(saved ?? ''), stages: /\bstages\b/.test(saved ?? '') });
export function toggledSidebar(saved, which) {
  const now = sidebarsOf(saved);
  if (which in now) now[which] = !now[which];
  return Object.keys(now).filter((k) => now[k]).join(' ');
}

// A sidebar ring pressed. Asking for Stages where the window has no room for them beside the Pages list puts the list away
// instead (2026-12-24: at 1100 wide the ring did nothing). showing: { pages, stages }, what he sees now. Gives { saved,
// room }: room false when even that is not enough.
export function pressedSidebar(saved, which, showing, width, sideHidden = false) {
  if (which !== 'stages' || showing?.stages) return { saved: toggledSidebar(saved, which), room: true };
  const now = sidebarsOf(saved);
  if (!stagesFit(width, sideHidden, now.pages)) now.pages = true;
  return { saved: now.pages ? 'pages' : '', room: stagesFit(width, sideHidden, now.pages) };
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
// dock: a page opens beside it, so the list has its ring to hide it (handoff 28). scraps: the ones to list; all: every
// note, to find where the project started.
export function notebookHtml(scraps, id, { open, mac = false, dock = false, all = scraps } = {}) {
  const { pinned, pages, stickers } = notebookOf(scraps, id);
  const title = (s) => esc(rowName({ ...s, text: wordsOfPage(s.text) }) || 'Empty page'); // a page's writing, never its log
  const link = (s) => `<li><button type="button" class="nb-sticker nb-link" data-open="${esc(s.id)}"><span>${title(s)}</span><span class="nb-meta">Open</span></button></li>`;
  const page = (s) => (s.nowProject ? link(s) : `<li><button type="button" class="nb-page${s.id === open ? ' open' : ''}" data-open="${esc(s.id)}"${s.id === open ? ' aria-current="true"' : ''}><b>${title(s)}</b><span class="nb-meta">${esc(pageMeta(s))}</span></button></li>`);
  const sticker = (s) => `<li><button type="button" class="nb-sticker" data-open="${esc(s.id)}"><span>${title(s)}</span><span class="nb-meta">${esc(shortDate(s))}</span></button></li>`;
  const hide = dock ? `<button type="button" class="ring-btn side-ring" data-side="pages" aria-label="Hide the pages" title="Hide the pages">${icon('sidebar')}</button>` : ''; // handoff 28
  const add = mac ? `<button type="button" class="nb-new" data-new-page><span class="ring-btn" aria-hidden="true">${icon('add')}</span><span>New page</span></button>` : '';
  const start = mac ? 'Press New page to start one' : 'Type above to start one';
  const list = (some) => `<ul class="nb-list">${some.map(page).join('')}</ul>`;
  const pinnedPart = pinned.length ? `<h3 class="sh">Pinned</h3>${list(pinned)}` : '';
  const pagesPart = pages.length ? `<h3 class="sh">Pages</h3>${list(pages)}` : pinned.length ? '' : `<h3 class="sh">Pages</h3><p class="nb-empty">No pages yet. ${start}, or open a note and press Page.</p>`;
  const stickersPart = stickers.length ? `<h3 class="sh">Notes · not pages yet</h3><ul class="nb-list">${stickers.map(sticker).join('')}</ul>` : '';
  // The projects inside it (2026-12-24: only its wall showed them).
  const inside = subProjectsOf(all, id).filter(onWall);
  const insidePart = inside.length ? `<h3 class="sh">Projects inside</h3><ul class="nb-list">${inside.map((p) => `<li><button type="button" class="nb-sticker nb-link" data-open="${esc(p.id)}"><span>${esc(nameOf(p))}</span><span class="nb-meta">Open</span></button></li>`).join('')}</ul>` : '';
  return `<nav class="nb-index" aria-label="The project's pages">${hide}${startedHtml(all?.find((p) => p.id === id), all)}${add}${pinnedPart}${pagesPart}${stickersPart}${insidePart}</nav>`;
}

// Where it started (handoff 26, a luggage tag since 29): a project made from a note links back to it; the note links on.
const byId = (scraps, id) => (id ? (scraps ?? []).find((s) => s.id === id) : undefined);
export function startedOf(project, scraps) {
  if (!project?.startedFrom) return null;
  const note = byId(scraps, project.startedFrom);
  return { id: project.startedFrom, name: note ? rowName({ ...note, text: wordsOfPage(note.text) }) || 'Empty page' : project.startedName || 'a note', link: !!note && onWall(note) };
}
const KIND = { page: 'Page', list: 'Checklist', points: 'Points' };
export function startedHtml(project, scraps) {
  const s = startedOf(project, scraps);
  if (!s) return '';
  const note = byId(scraps, s.id);
  const inside = byId(scraps, note?.project);
  const meta = note ? `${KIND[note.kind] ?? 'Note'} · ${!onWall(note) ? 'in the archive' : inside ? `in ${inside.title || 'a project'}` : 'on the main wall'} · ${dayOf(note.made)}` : '';
  return tagHtml({ caption: 'Where it started', name: s.name, meta, attrs: s.link ? `data-open="${esc(s.id)}"` : '', kind: 'started' });
}
// Every project made from the note, oldest first (2026-12-24: a second one hid the link to the first).
export const becameProjectsOf = (note, scraps) => (note ? (scraps ?? []).filter((p) => p.kind === 'project' && (p.id === note.becameProject || p.startedFrom === note.id)).sort((a, b) => a.made.localeCompare(b.made)) : []);
export function becameProjectHtml(note, scraps) {
  return becameProjectsOf(note, scraps).map((p) => tagHtml({ caption: 'Became a project', name: p.title || 'A project', meta: `Project · since ${dayOf(p.made)}`, attrs: `data-act="to-project" data-to="${esc(p.id)}"`, kind: 'became-project' })).join('');
}
