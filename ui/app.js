// STKRS starts here. On the Mac the page is served by the engine (bin/stkrs-engine.mjs) and keeps the notes
// folder through it; anywhere else (the phone, from GitHub Pages) it keeps scraps on the phone and syncs them with the
// private repo. Same screens either way.
import { makeEngineStore } from './data/engine-store.js';
import { makePhoneStore, pairFromAddress } from './data/phone-store.js';
import { makeWindowBar } from './components/window-bar.js';
import { wireCapture } from './components/capture.js';
import { toast } from './components/toast.js';
import { sheetOpen } from './components/sheet.js';
import { renderSide, renderWall } from './pages/wall.js';
import { renderRoutes } from './pages/routes.js';
import { openScrap } from './pages/scrap.js';
import { openSettings } from './pages/settings.js';
import { openHowFirstTime } from './pages/how.js';
import { showTextSize } from './components/text-size.js';
import { attachTo, showFiles, storeFiles } from './components/attach.js';
import { addUpdate, logFiles } from './logic/page-log.mjs';
import { newScrap } from './logic/ids.mjs';
import { ask } from './components/ask.js';
import { MOST_TITLE, withTitle } from './logic/titles.mjs';
import { icon } from './logic/icons.mjs';
import { jotAsList } from './logic/words.mjs';
import { placesAfterMove, shifted } from './logic/order.mjs';
import { isProject, mainWallOf, nameOf, projectWallOf } from './logic/projects.mjs';
import { bunchCards, makeProject, openProjectSettings, showProject } from './pages/projects.js';

const params = new URLSearchParams(location.search);
const local = ['127.0.0.1', 'localhost'].includes(location.hostname) && !params.has('phone');
const root = document.documentElement;
const state = { scraps: [], view: 'wall', query: '', store: null, mode: 'phone', open: '', shelf: '', archive: false, project: '' };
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

function render() {
  root.dataset.view = state.view;
  const project = state.view === 'wall' ? openProject() : null;
  if (!project) state.project = '';
  showProject(project, { capture, onBack: () => enterProject(''), onSettings: (p) => openProjectSettings(p, projectCtx, () => enterProject('')) });
  // What the wall shows: a project's own stickers, or the main wall (a search there, and the archive, take in the notes
  // inside projects too).
  const shown = project ? projectWallOf(state.scraps, project.id) : state.query || state.archive ? state.scraps : mainWallOf(state.scraps);
  const stickers = shown.filter((s) => !isProject(s));
  $('view-wall').hidden = state.view !== 'wall';
  $('view-routes').hidden = state.view !== 'routes';
  for (const tab of document.querySelectorAll('.tab')) tab.setAttribute('aria-current', tab.dataset.view === state.view ? 'page' : 'false');
  if (state.view === 'wall') {
    renderWall($('view-wall'), { scraps: shown, all: state.scraps, project, query: state.query, shelf: state.shelf, archive: state.archive, phone: state.mode === 'phone',
      paired: state.mode !== 'phone' || state.store.paired(), onOpen: openToType, onFilter: filter, onPair: settings, onMove: move, onKey: moveByKey, onLog: logFromWall,
      onBunch: project || state.archive ? null : (held, under) => bunchCards(held, under, projectCtx) });
    showFiles($('view-wall'), state.store); // the photos on the cards
  } else {
    renderRoutes($('view-routes'), state.scraps, open);
  }
  // A phone, or a Mac window too narrow for the left column, shows the rings as one row over the cards.
  renderSide($('side'), { scraps: stickers, shelf: state.shelf, small: state.mode === 'phone' || innerWidth <= 900, onFilter: filter });
  $('sync-line').textContent = state.store.status();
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
  async save(scrap) {
    const saved = await state.store.save(scrap);
    state.scraps = [...state.scraps.filter((s) => s.id !== saved.id), saved];
    render();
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
  state.shelf = '';
  state.view = 'wall';
  render();
  $('view-wall').scrollTop = 0;
}

// One scrap open, over the wall (on the Mac too, since the cards came in). A project card opens the project's wall.
function open(id, { typeNow = false } = {}) {
  if (isProject(ctx.get(id))) return enterProject(id);
  state.open = id;
  openScrap(id, { ...ctx, typeNow, open: (other) => open(other, { typeNow: state.mode !== 'phone' }), onClose: () => { if (state.open === id) { state.open = ''; render(); } } });
}

// A card pressed on the Mac's wall opens with the cursor already in its words (Starky, 2026-12-03: "click on the
// sticker itself and immediately start typing"). On the phone it opens to read, so the keyboard does not cover it.
const openToType = (id) => open(id, { typeNow: state.mode !== 'phone' });
const projectCtx = { all: () => state.scraps, save: (s) => ctx.save(s), remove: (id) => ctx.remove(id), now: () => new Date(), get from() { return state.mode === 'phone' ? 'phone' : 'mac'; } };

// A card dragged to a new place: only the cards whose place changes are saved (usually just the one moved), and the
// change syncs like any other. ids: its group's cards in their new order, as shown (with a shelf filter, only those).
async function move(ids, id) {
  const now = new Date().toISOString();
  try {
    for (const { id: at, place } of placesAfterMove(ids.map((x) => ctx.get(x)).filter(Boolean), id)) await ctx.save({ ...ctx.get(at), place, changed: now });
  } catch (error) {
    toast(error.message, true);
  }
}

// An arrow key on a focused card moves it one place, and the focus stays on it. Presses wait their turn: each one
// starts from the order the one before it left (quick presses used to start from the same order, and one was lost).
let keyMoves = Promise.resolve();
function moveByKey(ids, id, delta) {
  keyMoves = keyMoves.then(async () => {
    const box = document.querySelector(`#view-wall .card[data-id="${CSS.escape(id)}"]`)?.closest('.cards');
    const now = box?.order ? box.order.map((c) => c.dataset.id) : ids;
    const order = shifted(now, id, delta);
    if (order.join('\n') !== now.join('\n')) await move(order, id);
    document.querySelector(`#view-wall .card[data-id="${CSS.escape(id)}"] .card-open`)?.focus();
  });
  return keyMoves;
}

// Only one shelf's cards (a shelf pressed in the left column), or every shelf (''). "Back to the wall" leaves the archive.
function filter(shelf) {
  state.shelf = shelf;
  if (!shelf) state.archive = false;
  state.view = 'wall';
  render();
}

async function keep(text, { list = false, files = [] } = {}) {
  const words = list ? jotAsList(text) : text;
  let scrap = newScrap(words, { date: new Date(), from: state.mode === 'phone' ? 'phone' : 'mac', kind: list ? 'list' : '' });
  if (files.length) scrap = await attachTo(scrap, files, state.store, scrap.made, (why) => toast(why, true));
  if (!scrap.text.trim() && !scrap.files?.length) return; // every file was left out, and there were no words
  // After the plus, a title if he wants one (Starky, 2026-12-07, his pick). Return on an empty box, No title or
  // Escape keep the sticker without one: nothing he wrote is ever lost here.
  const named = await ask({ title: 'Add a title?', words: 'Return with the box empty keeps it without one.',
    field: { label: 'Title', placeholder: 'A title for this sticker', most: MOST_TITLE, oneLine: true }, yes: 'Add title', no: 'No title' });
  if (named.ok && named.text) scrap = withTitle(scrap, named.text, scrap.made);
  const project = openProject(); // typed on a project's wall: it lands in the project
  if (project) scrap = { ...scrap, project: project.id };
  try {
    await ctx.save(scrap);
    toast(project ? `Kept, in ${nameOf(project)}.` : `Kept, on ${scrap.shelf}.`);
  } catch (error) {
    toast(error.message, true);
  }
}

// An update kept from a page's card on the wall (ui/components/card-log.js), as in the open page.
async function logFromWall(id, words, files) {
  const page = state.scraps.find((s) => s.id === id);
  if (!page) return;
  const names = files.length ? await storeFiles(page, files, state.store, (why) => toast(why, true), logFiles(page.text)) : [];
  const now = new Date();
  const text = addUpdate(page.text, { words, files: names }, now);
  if (text === page.text) return;
  try { await ctx.save({ ...page, text, changed: now.toISOString() }); toast('Update kept.'); } catch (error) { toast(error.message, true); }
}

// The archive: the wall shows only the notes put away, until "Back to the wall".
function showArchive() { state.archive = true; state.shelf = ''; state.project = ''; state.view = 'wall'; render(); }

function settings() { openSettings({ store: state.store, mode: state.mode, scraps: () => state.scraps, refresh: reload, onArchive: showArchive, onNewProject: () => { enterProject(''); makeProject(projectCtx); } }); }

async function start() {
  const picked = await pickStore();
  state.store = picked.store;
  state.mode = picked.mode;
  root.classList.add(state.mode === 'phone' ? 'phone' : 'mac');
  showTextSize(state.mode);
  // The rings go in with the class, before the notes arrive, so nothing under them jumps once they do.
  renderSide($('side'), { scraps: [], shelf: '', small: state.mode === 'phone' || innerWidth <= 900, onFilter: () => {} });
  $('search-btn').innerHTML = icon('search');
  $('settings-btn').innerHTML = icon('options');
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

start();
