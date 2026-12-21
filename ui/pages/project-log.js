// A PROJECT'S STAGES COLUMN, PRESSED (handoff item 10; ui/logic/stage-column-html.mjs draws it). It replaced the
// project log and Life of the project: one timeline of stages, each with what came in during it. Its bar adds updates
// about the whole project (kept in the project's own file under its description, as the project log was), landing in
// the current stage. On the Mac it sits down the right of the project's Wall and Notebook (#plog) and scrolls on its
// own; on the phone it is the Stages tab; in a small Mac window it comes under the wall. Loaded only once a project is
// open, so the main wall starts as fast.
// deps: { get(id) -> the scrap now, all(), save(scrap, { quiet }), store(), now(), onStage({ add, pick }), onOpen(id),
// picked() -> the stage shown alone or -1 }
import { stageColumnHtml } from '../logic/stage-column-html.mjs';
import { fitLog, wireLog } from './page-log.js';
import { removeStageNow, renameStageAsk } from './stages.js';
import { showFiles } from '../components/attach.js';
import { toast } from '../components/toast.js';
import { toggleSidebar } from './notebook.js';
import { icon } from '../logic/icons.mjs';

const root = document.documentElement;
let box = null; // one column, kept between draws so what he is typing and the photos he picked stay
let shownId = '';
let armed = -1; // the stage whose Remove was pressed once
let deps = null;

const sizeBox = (field) => { field.style.height = 'auto'; field.style.height = `${field.scrollHeight}px`; };
const project = () => deps.get(shownId);

function make() {
  const el = document.createElement('div');
  el.className = 'plog-box';
  const clearBar = () => {
    const field = el.querySelector('.log-words');
    if (field) { field.value = ''; sizeBox(field); }
    const chips = el.querySelector('.log-picked');
    if (chips) chips.innerHTML = '';
  };
  const save = async (next, said, quiet) => {
    try { await deps.save(next, { quiet }); if (said) toast(said); } catch (error) { toast(error.message, true); }
  };
  wireLog(el, {
    get: project,
    keep: async (next, said) => { clearBar(); await save(next, said, false); },
    quiet: (next, said) => save(next, said, true),
    flush: async () => {},
    store: () => deps.store(),
    now: () => deps.now(),
    say: (why) => toast(why, true),
  });
  // On the phone its green bar opens the green box with Update on (handoff 27): one way to write a project update.
  const onPhoneBar = (event) => root.classList.contains('phone') && event.target.closest?.('.log-add');
  el.addEventListener('pointerdown', (event) => { if (onPhoneBar(event)) event.preventDefault(); }); // no keyboard for the bar itself
  el.addEventListener('click', (event) => {
    if (!onPhoneBar(event)) return;
    event.preventDefault();
    event.stopPropagation();
    document.dispatchEvent(new Event('jot-update'));
  }, true);
  el.addEventListener('input', (event) => { if (event.target.matches?.('.log-text, .log-words')) sizeBox(event.target); });
  el.addEventListener('click', (event) => {
    const hit = (key) => event.target.closest(`[data-${key}]`);
    const now = project();
    if (!now) return undefined;
    if (hit('side')) return toggleSidebar(now.id, 'stages'); // handoff 28: Stages hide, the page gets the room
    if (hit('stage-add')) return deps.onStage({ add: true });
    if (hit('open')) return deps.onOpen(hit('open').dataset.open);
    if (hit('stage-pick')) return deps.onStage({ pick: Number(hit('stage-pick').dataset.stagePick) });
    if (hit('stage-rename')) return renameStageAsk(now, Number(hit('stage-rename').dataset.stageRename), deps);
    const remove = hit('stage-remove');
    if (!remove) return undefined;
    const i = Number(remove.dataset.stageRemove);
    if (armed !== i) { armed = i; return paintProjectLog(now, last); }
    armed = -1;
    if (deps.picked() >= 0) deps.onStage({ pick: deps.picked() }); // shown alone: back to all stages first
    return removeStageNow(now, i, deps);
  });
  return el;
}

let last = null;
// Draws the column of the project open now. wall: the wall's element (the column goes at its foot when small), side:
// #plog. small: a phone or a narrow Mac window.
export function paintProjectLog(open, where) {
  last = where;
  deps = where.deps;
  box ??= make();
  if (shownId !== open.id) armed = -1;
  const bar = shownId === open.id ? box.querySelector('.log-add') : null;
  const typing = bar?.contains(document.activeElement);
  const list = box.querySelector('.sc-stages');
  const kept = list?.scrollTop ?? 0;
  shownId = open.id;
  // Beside a notebook on the Mac, its ring to hide it (handoff 28).
  const ring = !where.small && root.dataset.book === 'notebook' ? `<button type="button" class="ring-btn side-ring" data-side="stages" aria-label="Hide the stages" title="Hide the stages">${icon('sidebar')}</button>` : '';
  box.innerHTML = ring + stageColumnHtml(open, deps.all(), { picked: deps.picked(), armed, phone: root.classList.contains('phone') });
  if (bar) box.querySelector('.log-add').replaceWith(bar); // his half-typed update and picked files stay
  root.toggleAttribute('data-plog', !where.small);
  where.side.hidden = where.small;
  (where.small ? where.wall : where.side).append(box);
  fitLog(box);
  showFiles(box, deps.store());
  const again = box.querySelector('.sc-stages');
  if (again) again.scrollTop = kept;
  if (typing) bar.querySelector('.log-words')?.focus();
}
