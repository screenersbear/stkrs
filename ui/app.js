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
import { newId, newScrap } from './logic/ids.mjs';
import { batchesOf, fromKeepFiles } from './logic/keep-import.mjs';
import { icon } from './logic/icons.mjs';
import { jotAsList, toggleItem } from './logic/words.mjs';
import { placesAfterMove, shifted } from './logic/order.mjs';

const params = new URLSearchParams(location.search);
const local = ['127.0.0.1', 'localhost'].includes(location.hostname) && !params.has('phone');
const root = document.documentElement;
const state = { scraps: [], view: 'wall', query: '', store: null, mode: 'phone', open: '', shelf: '' };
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

function render() {
  root.dataset.view = state.view;
  $('view-wall').hidden = state.view !== 'wall';
  $('view-routes').hidden = state.view !== 'routes';
  for (const tab of document.querySelectorAll('.tab')) tab.setAttribute('aria-current', tab.dataset.view === state.view ? 'page' : 'false');
  if (state.view === 'wall') {
    renderWall($('view-wall'), { scraps: state.scraps, query: state.query, shelf: state.shelf, phone: state.mode === 'phone',
      paired: state.mode !== 'phone' || state.store.paired(), onOpen: openToType, onTick: tick, onFilter: filter, onPair: settings, onMove: move, onKey: moveByKey });
  } else {
    renderRoutes($('view-routes'), state.scraps, open);
  }
  // A phone, or a Mac window too narrow for the left column, shows the rings as one row over the cards.
  renderSide($('side'), { scraps: state.scraps, shelf: state.shelf, small: state.mode === 'phone' || innerWidth <= 900, onFilter: filter });
  $('sync-line').textContent = state.store.status();
}

async function reload() {
  state.scraps = await state.store.list();
  if (!sheetOpen()) render();
  else $('sync-line').textContent = state.store.status();
}

const ctx = {
  get: (id) => state.scraps.find((s) => s.id === id) ?? null,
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

// One scrap open, over the wall (on the Mac too, since the cards came in).
function open(id, { typeNow = false } = {}) {
  state.open = id;
  openScrap(id, { ...ctx, typeNow, onClose: () => { if (state.open === id) { state.open = ''; render(); } } });
}

// A card pressed on the Mac's wall opens with the cursor already in its words (Starky, 2026-12-03: "click on the
// sticker itself and immediately start typing"). On the phone it opens to read, so the keyboard does not cover it.
const openToType = (id) => open(id, { typeNow: state.mode !== 'phone' });

// A checklist's dot pressed on the wall: ticked there and then, without opening the note.
function tick(id, index) {
  const scrap = ctx.get(id);
  if (scrap) ctx.save({ ...scrap, text: toggleItem(scrap.text, index), changed: new Date().toISOString() }).catch((error) => toast(error.message, true));
}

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

// An arrow key on a focused card moves it one place, and the focus stays on it.
async function moveByKey(ids, id, delta) {
  const order = shifted(ids, id, delta);
  if (order.join('\n') !== ids.join('\n')) await move(order, id);
  document.querySelector(`#view-wall .card[data-id="${CSS.escape(id)}"] .card-open`)?.focus();
}

// Only one shelf's cards (a shelf pressed in the left column), or every shelf ('').
function filter(shelf) {
  state.shelf = shelf;
  state.view = 'wall';
  render();
}

async function keep(text, { list = false } = {}) {
  const words = list ? jotAsList(text) : text;
  const scrap = newScrap(words, { date: new Date(), from: state.mode === 'phone' ? 'phone' : 'mac', kind: list ? 'list' : '' });
  try {
    await ctx.save(scrap);
    toast(`Kept, on ${scrap.shelf}.`);
  } catch (error) {
    toast(error.message, true);
  }
}

async function importKeep(files) {
  const { scraps, skipped } = fromKeepFiles(files, (date) => newId(date));
  if (!scraps.length) return toast(skipped ? 'None of those were Keep notes. Choose the .json files from the Keep folder.' : 'Nothing chosen.', true);
  // In batches, so a whole Takeout folder (a thousand notes and more) fits; he sees how far it has got.
  let added = 0;
  let already = 0;
  const batches = batchesOf(scraps);
  try {
    let sent = 0;
    for (const batch of batches) {
      sent += batch.length;
      if (batches.length > 1) toast(`Bringing in from Keep: ${sent} of ${scraps.length}...`);
      const got = await state.store.importMany(batch);
      added += got.added ?? 0;
      already += got.skipped ?? 0;
    }
  } catch (error) {
    await reload();
    return toast(`Stopped after ${added} of ${scraps.length}: ${error.message}. Choose them again to bring in the rest.`, true);
  }
  await reload();
  toast(`Brought in ${added} from Keep${already ? ` (${already} already here)` : ''}. Each one is sorted.`);
}

function settings() { openSettings({ store: state.store, mode: state.mode, scraps: () => state.scraps, importKeep, refresh: reload }); }

async function start() {
  const picked = await pickStore();
  state.store = picked.store;
  state.mode = picked.mode;
  root.classList.add(state.mode === 'phone' ? 'phone' : 'mac');
  $('search-btn').innerHTML = icon('search');
  $('settings-btn').innerHTML = icon('options');
  const capture = wireCapture({ form: $('capture'), onKeep: keep, returnKeeps: state.mode !== 'phone' });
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
  addEventListener('resize', () => { if (Math.abs(innerWidth - width) > 40 && state.view === 'wall') { width = innerWidth; render(); } });
  await reload();
  state.store.watch(reload);
  if (state.mode !== 'phone') capture.focus();
  openHowFirstTime();
}

start();
