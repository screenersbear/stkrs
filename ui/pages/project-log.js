// THE STAGES PANEL, PRESSED (handoff items 10 and 29; ui/logic/stage-column-html.mjs draws it): on top the switch between
// stages, under it the log of the stage he is on, or of all of them. Its bar adds updates about the whole project (kept
// in the project's own file under its description), in the stage he is on. On the Mac it sits down the right of the
// project's Wall and Notebook (#plog) and scrolls on its own; on the phone it is the Stages tab; in a small Mac window
// it comes under the wall. Loaded only once a project is open, so the main wall starts as fast.
// deps: { get(id) -> the scrap now, all(), save(scrap, { quiet }), store(), now(), onStage({ add, pick }), onOpen(id),
// stage() -> { here (the stage he is on), all (every stage shown) } }
import { stageColumnHtml } from '../logic/stage-column-html.mjs';
import { fitLog, wireLog } from './page-log.js';
import { deleteStageNow, renameStageAsk } from './stages.js';
import { stagesOf } from '../logic/stages.mjs';
import { keepsUpdate, updateSent, waitingUpdate } from '../components/log-draft.js';
import { showFiles } from '../components/attach.js';
import { toast } from '../components/toast.js';
import { toggleSidebar } from './notebook.js';
import { icon } from '../logic/icons.mjs';

const root = document.documentElement;
let box = null; // one column, kept between draws so what he is typing and the photos he picked stay
let shownId = '';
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
    stage: () => stagesOf(project())[deps.stage().here],
    keep: async (next, said) => { clearBar(); await save(next, said, false); },
    quiet: (next, said) => save(next, said, true),
    flush: async () => {},
    sent: () => updateSent(shownId),
    store: () => deps.store(),
    now: () => deps.now(),
    say: (why) => toast(why, true),
  });
  keepsUpdate(el, () => shownId);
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
    if (!hit('stage-delete')) return undefined;
    const i = Number(hit('stage-delete').dataset.stageDelete);
    return deleteStageNow(now, i, deps).then((gone) => { if (gone) deps.onStage({ pick: Math.max(0, i - 1) }); }); // on to the stage its things went to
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
  const bar = shownId === open.id ? box.querySelector('.log-add') : null;
  const typing = bar?.contains(document.activeElement);
  const list = box.querySelector('.stage-col'); // it scrolls as one on the Mac
  const kept = list?.scrollTop ?? 0;
  shownId = open.id;
  // Beside a notebook on the Mac, its ring to hide it (handoff 28).
  const ring = !where.small && root.dataset.book === 'notebook' ? `<button type="button" class="ring-btn side-ring" data-side="stages" aria-label="Hide the stages" title="Hide the stages">${icon('sidebar')}</button>` : '';
  box.innerHTML = ring + stageColumnHtml(open, deps.all(), deps.stage());
  if (!bar) waitingUpdate(box, open.id);
  if (bar) box.querySelector('.log-add').replaceWith(bar); // his half-typed update and picked files stay
  root.toggleAttribute('data-plog', !where.small);
  where.side.hidden = where.small;
  (where.small ? where.wall : where.side).append(box);
  fitLog(box);
  showFiles(box, deps.store());
  const again = box.querySelector('.stage-col');
  if (again) again.scrollTop = kept;
  if (typing) bar.querySelector('.log-words')?.focus();
}
