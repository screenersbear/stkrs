// STKRS starts here. On the Mac the page is served by the engine (bin/stkrs-engine.mjs) and keeps the notes
// folder through it; anywhere else (the phone, from GitHub Pages) it keeps scraps on the phone and syncs them with the
// private repo. Same screens either way.
import { makeEngineStore } from './data/engine-store.js';
import { makePhoneStore, pairFromAddress } from './data/phone-store.js';
import { makeWindowBar } from './components/window-bar.js';
import { wireCapture } from './components/capture.js';
import { toast } from './components/toast.js';
import { openNow, sheetOpen } from './components/sheet.js';
import { renderSide, renderWall } from './pages/wall.js';
import { renderRoutes } from './pages/routes.js';
import { renderNotebook } from './pages/notebook.js';
import { viewKey, viewOf } from './logic/notebook.mjs';
import { openScrap } from './pages/scrap.js';
import { openSettings } from './pages/settings.js';
import { openHowFirstTime } from './pages/how.js';
import { showTextSize } from './components/text-size.js';
import { wireSideToggle } from './components/side-toggle.js';
import { attachTo, showFiles } from './components/attach.js';
import { logFromWall, pinFromWall } from './pages/wall-acts.js';
import { newScrap } from './logic/ids.mjs';
import { ask } from './components/ask.js';
import { MOST_TITLE, withTitle } from './logic/titles.mjs';
import { icon } from './logic/icons.mjs';
import { jotAsList } from './logic/words.mjs';
import { isProject, mainWallOf, nameOf, projectWallOf } from './logic/projects.mjs';
import { makeProject, openProjectSettings, showProject } from './pages/projects.js';
import { newStage, showLife, showStageHead } from './pages/stages.js';
import { idsInStage } from './logic/stages.mjs';
import { lookFor, lookExtras, touchesOf } from './logic/screen-look.mjs';

const params = new URLSearchParams(location.search);
const local = ['127.0.0.1', 'localhost'].includes(location.hostname) && !params.has('phone');
const root = document.documentElement;
const state = { scraps: [], view: 'wall', query: '', store: null, mode: 'phone', look: 'phone', open: '', shelf: '', archive: false, project: '', stage: -1, life: false, plog: false };
let capture = null;
const $ = (id) => document.getElementById(id);

async function pickStore() {
  if (local) {
    const store = makeEngineStore({ key: params.get('k') ?? '' });
    const hello = await store.hello().catch(() => ({}));
    if (hello.ok && hello.app === 'stkrs') return { store, mode: hello.mode };
  }
  pairFromAddress();
  return { store: makePhoneStore(), mode: 'phone' };
}

// The project open now (its own wall), or null for the main wall.
const openProject = () => (state.project ? state.scraps.find((s) => s.id === state.project && isProject(s)) ?? null : null);

// The view he left a project in on this device (handoff 9B): its Wall or its Notebook. Kept in the page's own storage,
// which may be missing (a private window): then it is the Wall.
function bookView(id) {
  try { return viewOf(localStorage.getItem(viewKey(id))); } catch { return 'wall'; }
}
function setBookView(id, view) {
  state.plog = view === 'log'; // the phone's Log tab: the project's log in the wall's place
  if (!state.plog) try { localStorage.setItem(viewKey(id), viewOf(view)); } catch { /* the view is only a convenience */ }
  state.bookShown = '';
  render();
  $('view-wall').scrollTop = 0;
}

function render() {
  root.dataset.view = state.view;
  const project = state.view === 'wall' ? openProject() : null;
  if (!project) state.project = '';
  const book = project && !state.query ? bookView(project.id) : 'wall';
  const only = project && state.stage >= 0 ? idsInStage(project, state.scraps, state.stage) : null; // one stage only (9C)
  if (!only) state.stage = -1;
  if (book !== 'notebook' && openNow()?.docked) openNow().close(true); // the page docked in a notebook goes with it
  const logTab = !!project && state.plog && state.look === 'phone';
  root.toggleAttribute('data-log-tab', logTab);
  showProject(project, { capture, view: logTab ? 'log' : book, onView: (v) => setBookView(project.id, v), onBack: () => enterProject(''), onSettings: (p) => openProjectSettings(p, projectCtx, () => enterProject('')), onStage: (what) => onStage(project, what) });
  // What the wall shows: a project's own stickers, or the main wall (a search there, and the archive, take in the notes
  // inside projects too).
  const all = project ? projectWallOf(state.scraps, project.id) : state.query || state.archive ? state.scraps : mainWallOf(state.scraps);
  const shown = only ? all.filter((s) => only.has(s.id)) : all;
  const stickers = shown.filter((s) => !isProject(s));
  $('view-wall').hidden = state.view !== 'wall';
  $('view-routes').hidden = state.view !== 'routes';
  for (const tab of document.querySelectorAll('.tab')) tab.setAttribute('aria-current', tab.dataset.view === state.view ? 'page' : 'false');
  if (logTab) {
    for (const el of [...$('view-wall').children]) if (!el.matches('.plog-box')) el.remove(); // the log stays as he types
  } else if (book === 'notebook') {
    showNotebook(project, only);
  } else if (state.view === 'wall') {
    renderWall($('view-wall'), { scraps: shown, all: state.scraps, project, query: state.query, shelf: state.shelf, archive: state.archive, phone: state.mode === 'phone',
      paired: state.mode !== 'phone' || state.store.paired(), onOpen: openToType, onFilter: filter, onPair: settings, onLog: (id, w, f) => logFromWall(ctx, id, w, f), onPin: (id) => pinFromWall(ctx, id),
      onNewProject: () => makeProject(projectCtx, enterProject) });
    showFiles($('view-wall'), state.store); // the photos on the cards
  } else {
    renderRoutes($('view-routes'), state.scraps, open);
  }
  if (only && !logTab) showStageHead($('view-wall'), project, state.stage, stickers.length);
  paintLife(project);
  paintLog(project && book !== 'notebook' ? project : null, logTab);
  // A phone, or a Mac window too narrow for the left column, shows the rings as one row over the cards.
  renderSide($('side'), { scraps: stickers, shelf: state.shelf, small: state.look === 'phone' || innerWidth <= 900, onFilter: filter });
  $('sync-line').textContent = state.store.status();
}

// A project's notebook (handoff 9B). On the Mac a page opens docked at the right, and the newest page is opened there
// the first time the notebook is shown; on the phone a page opens full screen.
function showNotebook(project, only) {
  const mac = state.look !== 'phone';
  const pane = renderNotebook($('view-wall'), { scraps: only ? state.scraps.filter((s) => isProject(s) || only.has(s.id)) : state.scraps, project, open: openNow()?.docked ? state.open : '', mac,
    onOpen: (id) => open(id, { typeNow: false, inside: mac ? pane : null }), onNewPage: () => newPage(project, pane) });
  showFiles($('view-wall'), state.store);
  if (!mac || state.bookShown === project.id || openNow()) return;
  state.bookShown = project.id;
  const first = $('view-wall').querySelector('.nb-page');
  if (first) open(first.dataset.open, { inside: pane });
}

// New page (the Mac's notebook): asks only for a title, then opens the empty page beside the list, ready to write.
async function newPage(project, pane) {
  const named = await ask({ title: 'New page', words: 'Only a title. It opens empty, ready to write.',
    field: { label: 'Title', placeholder: 'A title for the page', most: MOST_TITLE, oneLine: true }, yes: 'Start page', no: 'Not now' });
  if (!named.ok || !named.text) return;
  const date = new Date();
  const page = withTitle({ ...newScrap('', { date, from: projectCtx.from, kind: 'page' }), kind: 'page', project: project.id }, named.text, date.toISOString());
  try { await ctx.save(page); } catch (error) { toast(error.message, true); return; }
  open(page.id, { typeNow: true, inside: pane });
}

// The stage path pressed (handoff 9C): Life of the project, New stage, or one stage only (pressed again: all stages).
// On the Mac Life stays beside the wall while a stage is picked; on the phone it closes to show the wall.
function onStage(project, { life, add, pick }) {
  if (add) return newStage(project, projectCtx);
  if (life) state.life = !state.life;
  if (pick !== undefined) {
    state.stage = pick === state.stage || Number.isNaN(pick) ? -1 : pick;
    if (state.stage >= 0) state.life = state.look !== 'phone';
  }
  render();
  $('view-wall').scrollTop = 0;
  return undefined;
}
function paintLife(project) {
  const on = !!project && state.life;
  const mac = state.look !== 'phone';
  root.toggleAttribute('data-life', on);
  $('life').hidden = !on;
  if (!mac && $('life').parentElement !== document.body) document.body.append($('life')); // over the band, the whole screen
  if (!on) return;
  showLife($('life'), project, { ...projectCtx, all: () => state.scraps }, { mac, picked: state.stage,
    onPick: (i) => onStage(project, { pick: i }), onClose: () => { state.life = false; render(); },
    onOpen: (id) => { if (!mac) state.life = false; open(id, { typeNow: false }); } });
}

// A project's log (Starky, 2026-12-12): down the right of its wall on the Mac, under it in a small Mac window, and on
// the phone under its Log tab. Its code loads only once a project is open.
function paintLog(project, logTab) {
  const small = state.look === 'phone' || innerWidth <= 900;
  if (!project || (state.look === 'phone' && !logTab)) { root.removeAttribute('data-plog'); $('plog').hidden = true; return undefined; }
  return import('./pages/project-log.js').then((m) => { if (openProject()?.id === project.id) m.paintProjectLog(openProject(), { wall: $('view-wall'), side: $('plog'), small, deps: ctx }); });
}

async function reload() {
  state.scraps = await state.store.list();
  if (!sheetOpen()) render();
  else $('sync-line').textContent = state.store.status();
}

const ctx = {
  get: (id) => state.scraps.find((s) => s.id === id) ?? null,
  all: () => state.scraps,
  store: () => state.store,
  now: () => new Date(),
  async save(scrap, { quiet = false } = {}) { // quiet: kept without drawing again (a log update's words, as he leaves the box)
    const saved = await state.store.save(scrap);
    state.scraps = [...state.scraps.filter((s) => s.id !== saved.id), saved];
    if (!quiet) render();
    return saved;
  },
  async remove(id) {
    await state.store.remove(id);
    state.scraps = state.scraps.filter((s) => s.id !== id);
    render();
  },
};

// A project's own wall (an id), or back to the main wall (''). The wall starts at its top.
function enterProject(id) {
  state.project = id;
  state.bookShown = '';
  state.shelf = '';
  state.stage = -1;
  state.life = false;
  state.plog = false;
  state.view = 'wall';
  render();
  $('view-wall').scrollTop = 0;
}

// One scrap open, over the wall (on the Mac too, since the cards came in). A project card opens the project's wall.
// inside: the notebook's page column, to open it docked there (the Mac's notebook).
function open(id, { typeNow = false, inside = null } = {}) {
  if (isProject(ctx.get(id))) return enterProject(id);
  state.open = id;
  openScrap(id, { ...ctx, typeNow, inside, open: (other) => open(other, { typeNow: state.mode !== 'phone', inside }), onClose: () => { if (state.open === id) { state.open = ''; render(); } } });
  if (inside) render(); // the list marks the page open now
}

// A card pressed on the Mac's wall opens with the cursor already in its words (Starky, 2026-12-03: "click on the
// sticker itself and immediately start typing"). On the phone it opens to read, so the keyboard does not cover it.
const openToType = (id) => open(id, { typeNow: state.mode !== 'phone' });
const projectCtx = { all: () => state.scraps, save: (s) => ctx.save(s), remove: (id) => ctx.remove(id), now: () => new Date(), store: () => state.store, get from() { return state.mode === 'phone' ? 'phone' : 'mac'; } };

// Only one shelf's cards (a shelf pressed in the left column), or every shelf (''). "Back to the wall" leaves the archive.
function filter(shelf) {
  state.shelf = shelf;
  if (!shelf) state.archive = false;
  state.view = 'wall';
  render();
}

async function keep(text, { list = false, page = false, files = [] } = {}) { // page: the jot bar's Page switch
  const words = list ? jotAsList(text) : text;
  let scrap = newScrap(words, { date: new Date(), from: state.mode === 'phone' ? 'phone' : 'mac', kind: list ? 'list' : page ? 'page' : '' });
  if (files.length) scrap = await attachTo(scrap, files, state.store, scrap.made, (why) => toast(why, true));
  if (!scrap.text.trim() && !scrap.files?.length) return; // every file was left out, and there were no words
  // After the plus, a title if he wants one (Starky, 2026-12-07, his pick). Return on an empty box, No title or
  // Escape keep the sticker without one: nothing he wrote is ever lost here.
  const named = await ask({ title: 'Add a title?', words: 'Return with the box empty keeps it without one.',
    field: { label: 'Title', placeholder: 'A title for this sticker', most: MOST_TITLE, oneLine: true }, yes: 'Add title', no: 'No title' });
  if (named.ok && named.text) scrap = withTitle(scrap, named.text, scrap.made);
  const project = openProject(); // typed on a project's wall: it lands in the project
  if (project) scrap = { ...scrap, project: project.id };
  if (project && bookView(project.id) === 'notebook') scrap = { ...scrap, kind: 'page' }; // "New page" in its notebook
  try {
    await ctx.save(scrap);
    toast(project ? `Kept, in ${nameOf(project)}.` : `Kept, on ${scrap.shelf}.`);
  } catch (error) {
    toast(error.message, true);
  }
}

// The archive: the wall shows only the notes put away, until "Back to the wall".
function showArchive() { state.archive = true; state.shelf = ''; state.project = ''; state.view = 'wall'; render(); }

function settings() { openSettings({ store: state.store, mode: state.mode, scraps: () => state.scraps, refresh: reload, onArchive: showArchive }); }

async function start() {
  const picked = await pickStore();
  state.store = picked.store;
  state.mode = picked.mode;
  state.look = lookFor(state.mode, screen.width, screen.height, touchesOf(navigator, window)); // an iPad keeps notes like the phone, looks like the Mac
  root.classList.add(state.look, ...lookExtras(state.mode, state.look));
  root.dataset.mode = state.mode;
  showTextSize(state.mode);
  // The rings go in with the class, before the notes arrive, so nothing under them jumps once they do.
  renderSide($('side'), { scraps: [], shelf: '', small: state.look === 'phone' || innerWidth <= 900, onFilter: () => {} });
  $('search-btn').innerHTML = icon('search');
  $('settings-btn').innerHTML = icon('options');
  wireSideToggle($('side-btn'), () => { if (state.view === 'wall') render(); });
  capture = wireCapture({ form: $('capture'), onKeep: keep, returnKeeps: state.mode !== 'phone' });
  if (state.mode !== 'phone') {
    const bar = makeWindowBar({ onCompact: (on) => { bar.setSmall(on); bar.post({ compact: on }); toast(on ? 'Small window.' : 'Full window.'); } });
    window.bwCompact = (on) => bar.setSmall(on);
    window.bwCapture = () => { state.view = 'wall'; render(); capture.focus(); };
  } else if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  document.querySelector('.tabs').addEventListener('click', (event) => {
    const tab = event.target.closest('.tab');
    if (!tab) return;
    state.view = tab.dataset.view;
    state.project = ''; // the tabs are for the main wall and Routes
    render();
  });
  $('search-btn').addEventListener('click', () => {
    const find = $('find');
    find.hidden = !find.hidden;
    $('search-btn').setAttribute('aria-expanded', String(!find.hidden));
    if (find.hidden) { state.query = ''; $('find-text').value = ''; render(); } else $('find-text').focus();
  });
  $('find-text').addEventListener('input', (event) => { state.query = event.target.value; state.view = 'wall'; render(); });
  $('settings-btn').addEventListener('click', settings);
  $('view-wall').addEventListener('click', (event) => { if (event.target.closest('.stage-head [data-stage-pick]')) onStage(openProject(), { pick: -1 }); });
  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'f') { event.preventDefault(); if ($('find').hidden) $('search-btn').click(); else $('find-text').focus(); }
    if ((event.metaKey || event.ctrlKey) && event.key === 'n') { event.preventDefault(); window.bwCapture?.(); capture.focus(); }
  });
  let width = innerWidth;
  const refit = () => { if (state.view === 'wall') render(); }; // big titles are fitted in the real font, at his size
  document.fonts?.ready.then(refit);
  addEventListener('stkrs-text-size', refit);
  addEventListener('resize', () => { if (Math.abs(innerWidth - width) > 40 && state.view === 'wall') { width = innerWidth; render(); } });
  await reload();
  state.store.watch(reload);
  if (state.mode !== 'phone') capture.focus();
  openHowFirstTime();
}

if (!window.stkrsOld || import.meta.url.includes('/old/')) start(); // the copy for older Safari runs alone (index.html)
