// STKRS starts here. On the Mac the page is served by the engine (bin/stkrs-engine.mjs) and keeps the notes
// folder through it; anywhere else (the phone, from GitHub Pages) it keeps scraps on the phone and syncs them with the
// private repo. Same screens either way.
import { makeEngineStore } from './data/engine-store.js';
import { makeNotes } from './data/notes.js';
import { makeWindowBar } from './components/window-bar.js';
import { wireCapture } from './components/capture.js';
import { toast } from './components/toast.js';
import { openNow, sheetOpen } from './components/sheet.js';
import { renderSide, renderWall, repackCards } from './pages/wall.js';
import { renderRoutes } from './pages/routes.js';
import { newPage, renderNotebook } from './pages/notebook.js';
import { dockFits, viewKey, viewOf } from './logic/notebook.mjs';
import { openHowFirstTime } from './pages/how.js';
import { showTextSize } from './components/text-size.js';
import { wireSideToggle } from './components/side-toggle.js';
import { attachTo, showFiles } from './components/attach.js';
import { logFromWall, pinFromWall } from './pages/wall-acts.js';
import { newScrap } from './logic/ids.mjs';
import { withTitle } from './logic/titles.mjs';
import { wireFind } from './components/find.js';
import { icon } from './logic/icons.mjs';
import { MOST_FOUND } from './logic/search-html.mjs';
import { jotAsList } from './logic/words.mjs';
import { allInside, isProject, mainWallOf, nameOf, parentsOf, projectToOpen, projectWallOf } from './logic/projects.mjs';
import { makeProject, openProjectSettings, showProject, showStageHead } from './pages/projects.js';
import { idsInStage, stagesOf } from './logic/stages.mjs';
import { goToStage, stageNow, visitStages } from './components/stage-here.js';
import { onWall } from './logic/scrap-format.mjs';
import { fromOf, lookFor, lookExtras, touchesOf } from './logic/screen-look.mjs';

const params = new URLSearchParams(location.search);
const local = ['127.0.0.1', 'localhost'].includes(location.hostname) && !params.has('phone');
const root = document.documentElement, $ = (id) => document.getElementById(id);
const state = { scraps: [], bin: [], view: 'wall', query: '', store: null, mode: 'phone', look: 'phone', open: '', shelf: '', archive: false, project: '', all: false, plog: false, most: MOST_FOUND }; // all: every stage of the project shown (29)
let capture = null;
let leaveFind = null; // leaves the search and the archive (ui/components/find.js)
let ctx = null; // the notes and every way to change them (ui/data/notes.js), once the store is picked

async function pickStore() {
  if (local) {
    const store = makeEngineStore({ key: params.get('k') ?? '' });
    const hello = await store.hello().catch(() => ({}));
    if (hello.ok && hello.app === 'stkrs') return { store, mode: hello.mode, machine: hello.machine };
  }
  const { makePhoneStore, pairFromAddress } = await import('./data/phone-store.js'); // only here: the Mac's page never needs it
  return { store: makePhoneStore(), mode: 'phone', link: pairFromAddress(), pairAgain: () => pairFromAddress(location, history, true) };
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
  const stage = project ? stageNow(project, state.scraps) : {}; // the stage he is on (29)
  const only = project && !state.all && !state.query ? idsInStage(project, state.scraps, stage.here) : null; // its things alone; a search looks in them all
  if (book !== 'notebook' && openNow()?.docked) openNow().close(true); // the page docked in a notebook goes with it
  const logTab = !!project && state.plog && state.look === 'phone';
  root.toggleAttribute('data-log-tab', logTab);
  const parent = parentsOf(project, state.scraps)[0] ?? null, up = () => enterProject(parent?.id ?? ''); // back goes to the project it is in
  showProject(project, { capture, parent, stage, view: logTab ? 'log' : book, onView: (v) => setBookView(project.id, v), onBack: up, onSettings: (p, how) => openProjectSettings(p, ctx, up, how), onStage: (what) => onStage(project, what) });
  // What the wall shows: a project's own stickers, or the main wall (a search takes in the projects inside too, and so does the archive).
  const all = project ? (state.query ? allInside : projectWallOf)(state.scraps, project.id) : state.query || state.archive ? state.scraps : mainWallOf(state.scraps);
  const shown = only ? all.filter((s) => only.has(s.id) || isProject(s) || s.project !== project.id) : all;
  const stickers = shown.filter((s) => !isProject(s));
  $('view-wall').hidden = state.view !== 'wall';
  $('view-routes').hidden = state.view !== 'routes';
  for (const tab of document.querySelectorAll('.tab')) tab.setAttribute('aria-current', tab.dataset.view === state.view ? 'page' : 'false');
  if (logTab) {
    for (const el of [...$('view-wall').children]) if (!el.matches('.plog-box')) el.remove(); // the log stays as he types
  } else if (book === 'notebook') {
    showNotebook(project, only);
  } else if (state.view === 'wall') {
    renderWall($('view-wall'), { scraps: shown, all: state.scraps, project, query: state.query, shelf: state.shelf, archive: state.archive, phone: state.look === 'phone',
      paired: state.mode !== 'phone' || state.store.paired(), trouble: state.store.trouble?.() ?? '', onOpen: openToType, onFilter: filter, onPair: settings, onLog: (id, w, f) => logFromWall(ctx, id, w, f), onPin: (id) => pinFromWall(ctx, id), stageOf: (p) => stageNow(p, state.scraps), hold: { ...ctx, open: openToType, move: (id) => open(id, { move: true }) },
      onNewProject: () => makeProject(ctx, enterProject, project), most: state.most, onMore: () => { state.most += MOST_FOUND; render(); } });
    showFiles($('view-wall'), state.store); // the photos on the cards
  } else {
    renderRoutes($('view-routes'), state.scraps, open);
  }
  if (project && !logTab && !state.query) showStageHead($('view-wall'), project, stickers.filter(onWall).length, { all: state.all, here: stage.here });
  paintLog(project, logTab);
  // A phone, or a Mac window too narrow for the left column, shows the rings as one row over the cards.
  renderSide($('side'), { scraps: stickers, shelf: state.shelf, small: state.look === 'phone' || innerWidth <= 900, onFilter: filter }); repackCards($('view-wall'), state.look === 'phone');
  $('sync-line').textContent = ctx.line();
}

// A project's notebook (handoff 9B). On the Mac a page opens docked at the right, and the newest page is opened there
// the first time the notebook is shown; on the phone a page opens full screen.
// The Small window, or one too narrow for a page beside the list, docks nothing: a page opens over it as a note does.
function showNotebook(project, only) {
  const mac = state.look !== 'phone';
  const dock = mac && !root.classList.contains('small') && dockFits(innerWidth, root.hasAttribute('data-side-hidden'));
  if (!dock && openNow()?.docked) { const id = state.open; openNow().close(true); return open(id, { typeNow: false }); } // it stays open, over the window
  const listed = only ? state.scraps.filter((s) => isProject(s) || only.has(s.id)) : state.scraps;
  const pane = renderNotebook($('view-wall'), { scraps: listed, all: state.scraps, project, open: openNow()?.docked ? state.open : '', mac, dock,
    onOpen: (id) => open(id, { typeNow: false, inside: dock ? pane : null }), onNewPage: () => newPage(project, { from: root.dataset.from, save: ctx.save, open: (id) => open(id, { typeNow: true, inside: dock ? pane : null }) }) });
  showFiles($('view-wall'), state.store);
  if (!dock || state.bookShown === project.id || openNow()) return;
  state.bookShown = project.id;
  const first = $('view-wall').querySelector('.nb-page');
  if (first) open(first.dataset.open, { inside: pane });
}

// The stages pressed (item 29): New stage (he goes to it), a stage to go to (-1: all of them in one run), or on the phone
// the stage line's name, which opens the Stages tab. Only what shows and where new things land changes.
function onStage(project, { life, add, pick }) {
  if (add) return import('./pages/stages.js').then((m) => m.newStage(project, ctx)).then((made) => { if (made) onStage(openProject(), { pick: stagesOf(openProject()).length - 1 }); });
  if (life) state.plog = true;
  if (pick !== undefined) {
    state.all = pick < 0;
    if (pick >= 0) goToStage(project, pick);
    if (pick >= 0 && openNow()?.docked && !idsInStage(project, state.scraps, pick).has(state.open)) openNow().close(true); // the page beside the list is in another stage (2026-12-24)
  }
  render();
  $('view-wall').scrollTop = 0;
  return undefined;
}

// A project's Stages column (handoff 10): down the right of its Wall and Notebook on the Mac, under the wall in a small
// Mac window, and on the phone under its Stages tab. Its code loads only once a project is open.
function paintLog(project, logTab) {
  const small = state.look === 'phone' || innerWidth <= 900;
  if (!project || (state.look === 'phone' && !logTab)) { root.removeAttribute('data-plog'); $('plog').hidden = true; return undefined; }
  const deps = { ...ctx, onStage: (what) => onStage(openProject() ?? project, what), onOpen: (id) => open(id, { typeNow: false }), stage: () => ({ here: stageNow(openProject() ?? project, state.scraps).here, all: state.all }) };
  // Then the cards again: the column took width from the wall.
  return import('./pages/project-log.js').then((m) => { if (openProject()?.id === project.id) { m.paintProjectLog(openProject(), { wall: $('view-wall'), side: $('plog'), small, deps }); repackCards($('view-wall'), state.look === 'phone'); } });
}

async function reload() {
  await ctx.load();
  if (!sheetOpen()) return render();
  $('sync-line').textContent = ctx.line();
  return openNow().newer?.(); // an open note takes a newer version in (ui/pages/open-copy.js)
}

// A project's own wall (an id), or back to the main wall (''). The wall starts at its top.
function enterProject(id) {
  leaveFind();
  state.project = id;
  state.bookShown = '';
  state.shelf = '';
  state.all = false;
  state.plog = false;
  state.view = 'wall';
  visitStages(openProject(), state.scraps);
  render();
  $('view-wall').scrollTop = 0;
}

// The code for an open note, and for Options with the weekly review, comes in just after the wall is up (or at the first
// press, if that is sooner), so the wall itself shows sooner (2026-12-24).
let noteCode = null;
const loadNote = async () => { noteCode = await import('./pages/scrap.js'); return noteCode; };
const loadOptions = () => import('./pages/settings.js');

// One scrap open, over the wall (on the Mac too, since the cards came in). A project card opens the project's wall.
// inside: the notebook's page column, to open it docked there (the Mac's notebook).
function open(id, { typeNow = false, inside = null, offer = null, after = null, move = false } = {}) { // offer: 12B's stage offer; after: runs once it closes; move: Move open
  const into = projectToOpen(ctx.get(id), state.scraps); if (into) return enterProject(into); // a project, or the row a page left when it became one (22)
  state.open = id;
  const shown = ({ openScrap }) => openScrap(id, { ...ctx, typeNow, inside, offer, move, open: (other, more = {}) => open(other, { typeNow: state.mode !== 'phone', inside, ...more }), onClose: () => { if (state.open === id) { state.open = ''; render(); } after?.(); } });
  if (noteCode) shown(noteCode); else loadNote().then((code) => { if (state.open === id) shown(code); }).catch(() => { state.open = ''; toast('It did not open. Try again in a moment.', true); });
  if (inside) render(); // the list marks the page open now
  return undefined;
}

// A card pressed on the Mac's wall opens with the cursor already in its words (Starky, 2026-12-03: "click on the
// sticker itself and immediately start typing"). On the phone it opens to read, so the keyboard does not cover it.
const openToType = (id) => open(id, { typeNow: state.mode !== 'phone' });

// Command-N, and the Mac's shortcut from anywhere: the green bar, ready for a thought. What was open over it closes, and
// a project's notebook, which has no bar, gives way to its wall (2026-12-24: what he typed there went nowhere).
function jotNow() {
  openNow()?.close();
  state.view = 'wall';
  if (openProject() && bookView(state.project) === 'notebook') setBookView(state.project, 'wall'); else render();
  capture.open();
}

// Only one shelf's cards (a shelf pressed in the left column), or every shelf (''). "Back to the wall" leaves the archive.
function filter(shelf) {
  state.shelf = shelf;
  if (!shelf) state.archive = false;
  state.view = 'wall';
  render();
}

// The green box's Save (handoff 15): its words, the title typed first (none: its first line); page: the Page switch. Gives false when it was not kept, so the box takes the words back.
async function keep(text, { list = false, page = false, files = [], title = '', update = false } = {}) {
  if (update) return import('./pages/project-update.js').then((m) => m.keepProjectUpdate(openProject(), text, files, ctx)); // handoff 27
  const words = list ? jotAsList(text) : text;
  let scrap = newScrap(words, { date: new Date(), from: root.dataset.from, kind: list ? 'list' : page ? 'page' : '' });
  if (files.length) scrap = await attachTo(scrap, files, state.store, scrap.made, (why) => toast(why, true));
  if (!scrap.text.trim() && !scrap.files?.length) return false; // every file was left out, and there were no words
  if (title) scrap = withTitle(scrap, title, scrap.made);
  const project = openProject(); // typed on a project's wall: it lands in the project
  if (project) scrap = { ...scrap, project: project.id }; // in the stage he is on (ctx.save)
  if (project && !list && bookView(project.id) === 'notebook') scrap = { ...scrap, kind: 'page' }; // "New page" in its notebook (a checklist stays one)
  try {
    await ctx.save(scrap);
    const hidden = state.query || state.archive || (state.shelf && state.shelf !== scrap.shelf); // a search or another shelf is on: it would not show
    toast(project ? `Kept, in ${whereIn(project)}.` : `Kept, on ${scrap.shelf}.`, false, [hidden && { label: 'Show it', run: () => { leaveFind(); filter(''); } }, !project && { label: 'Move', run: () => open(scrap.id, { move: true }) }]);
    return true;
  } catch (error) {
    toast(error.message, true);
    return false;
  }
}

// "Harbor Coffee", or with stages, "Harbor Coffee, Shoot day": the stage he is on can differ from one device to another.
const whereIn = (project) => (stagesOf(project).length > 1 ? `${nameOf(project)}, ${stagesOf(project)[stageNow(project, state.scraps).here].name}` : nameOf(project));

// The archive: the wall shows only the notes put away, until "Back to the wall".
function showArchive() { leaveFind(); state.archive = true; state.most = MOST_FOUND; state.shelf = ''; state.project = ''; state.view = 'wall'; render(); }

// Options, and the weekly review of old notes it holds (Starky, 2026-12-15), which also asks by itself once a week.
const reviewCtx = () => ({ ...ctx, open: (id, after) => open(id, { typeNow: false, after }), refresh: () => { if (!sheetOpen()) render(); } });
const settings = () => loadOptions().then((m) => m.openSettings({ ...ctx, store: state.store, mode: state.mode, scraps: () => state.scraps, refresh: reload, onArchive: showArchive, onReview: () => m.openReviewNow(reviewCtx()) }));

async function start() {
  const picked = await pickStore();
  state.store = picked.store;
  state.mode = picked.mode;
  ctx = makeNotes(state, { store: state.store, render, say: toast });
  state.look = lookFor(state.mode, screen.width, screen.height, touchesOf(navigator, window)); // an iPad keeps notes like the phone, looks like the Mac
  root.classList.add(state.look, ...lookExtras(state.mode, state.look));
  root.dataset.mode = state.mode;
  root.dataset.from = fromOf(state.mode, picked.machine); // 'phone', 'mac' or 'pc': where a new note says it came from
  showTextSize(state.mode);
  // The rings go in with the class, before the notes arrive, so nothing under them jumps once they do.
  renderSide($('side'), { scraps: [], shelf: '', small: state.look === 'phone' || innerWidth <= 900, onFilter: () => {} });
  $('search-btn').innerHTML = icon('search');
  $('settings-btn').innerHTML = icon('options');
  wireSideToggle($('side-btn'), () => { if (state.view === 'wall') render(); });
  capture = wireCapture({ form: $('capture'), onKeep: keep, pageTools: (...a) => import('./components/jot-tools.js').then((m) => m.wireTools(...a)) }); // handoff 15
  if (state.mode !== 'phone') {
    const small = (on) => { bar.setSmall(on); if (openNow()?.docked) openNow().close(true); else render(); }; // a docked page can't fit the Small window
    const bar = makeWindowBar({ onCompact: (on) => { small(on); bar.post({ compact: on }); toast(on ? 'Small window.' : 'Full window.'); } });
    window.bwCompact = small;
    window.bwCapture = jotNow;
  } else if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {}); import('./components/phone-update.js').then((m) => m.watchUpdates()); // reloads after an update
  }
  document.querySelector('.tabs').addEventListener('click', (event) => {
    const tab = event.target.closest('.tab');
    if (!tab) return;
    leaveFind();
    state.view = tab.dataset.view;
    state.project = ''; // the tabs are for the main wall and Routes
    render();
  });
  leaveFind = wireFind(state, render);
  $('settings-btn').addEventListener('click', settings);
  $('view-wall').addEventListener('click', (event) => { const back = event.target.closest('.stage-head [data-stage-pick]'); if (back) onStage(openProject(), { pick: Number(back.dataset.stagePick) }); });
  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'f') { event.preventDefault(); if ($('find').hidden) $('search-btn').click(); else $('find-text').focus(); }
    if ((event.metaKey || event.ctrlKey) && event.key === 'n') { event.preventDefault(); jotNow(); }
  });
  let width = innerWidth;
  const refit = () => { if (state.view === 'wall') render(); }; // big titles are fitted in the real font, at his size
  document.fonts?.ready.then(refit);
  addEventListener('stkrs-text-size', refit);
  addEventListener('resize', () => { if (Math.abs(innerWidth - width) > 40 && state.view === 'wall') { width = innerWidth; render(); } });
  await reload();
  if (picked.link) import('./components/pair-ask.js').then((m) => m.takePairing(picked.link, () => { picked.pairAgain(); reload(); }, toast));
  ctx.clearOld(); // what has been in the Bin 30 days
  state.store.watch(reload, (seen) => import('./components/quiet.js').then((m) => m.watchQuiet(seen))); // the Mac app updates itself when he is not using it
  if (state.mode !== 'phone') capture.focus();
  const review = () => loadOptions().then((m) => m.weeklyReview(reviewCtx()));
  const howFirst = openHowFirstTime(); // a new device sees How it works first
  document.addEventListener('visibilitychange', review); // the Mac app stays open for days
  setTimeout(() => { loadNote(); loadOptions(); if (!howFirst) review(); }, 1500);
}

if (!window.stkrsOld || import.meta.url.includes('/old/')) start(); // the copy for older Safari runs alone (index.html)
