// A PROJECT'S LOG, PRESSED (Starky, 2026-12-12: "I love that an individual note has this capability, but also want it
// project wide"). The same log a page has (ui/logic/log-html.mjs draws it, ui/pages/page-log.js wires it), kept in the
// project's own file under its description. On the Mac it sits down the right of the project's wall (#plog) and
// scrolls on its own; on the phone, and in a small Mac window, it comes under the wall. New stage writes its own marked
// line in it (ui/logic/stages.mjs startStage). Loaded only once a project is open, so the main wall starts as fast.
// deps: { get(id) -> the scrap now, save(scrap, { quiet }) -> keeps it (quiet: without drawing again), store(), now() }
import { logHtml } from '../logic/log-html.mjs';
import { fitLog, wireLog } from './page-log.js';
import { showFiles } from '../components/attach.js';
import { toast } from '../components/toast.js';

const root = document.documentElement;
let box = null; // one log, kept between draws so what he is typing and the photos he picked stay
let shownId = '';

const sizeBox = (field) => { field.style.height = 'auto'; field.style.height = `${field.scrollHeight}px`; };

function make(deps) {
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
    get: () => deps.get(shownId),
    keep: async (next, said) => { clearBar(); await save(next, said, false); },
    quiet: (next, said) => save(next, said, true),
    flush: async () => {},
    store: () => deps.store(),
    now: () => deps.now(),
    say: (why) => toast(why, true),
  });
  el.addEventListener('input', (event) => { if (event.target.matches?.('.log-text, .log-words')) sizeBox(event.target); });
  return el;
}

// Draws the log of the project open now. wall: the wall's element (the log goes at its foot when small), side: #plog.
// small: a phone or a narrow Mac window.
export function paintProjectLog(project, { wall, side, small, deps }) {
  box ??= make(deps);
  const bar = shownId === project.id ? box.querySelector('.log-add') : null;
  const typing = bar?.contains(document.activeElement);
  const kept = box.querySelector('.project-log')?.scrollTop ?? 0;
  shownId = project.id;
  box.innerHTML = logHtml(project, { project: true });
  if (bar) box.querySelector('.log-add').replaceWith(bar); // his half-typed update and picked files stay
  root.toggleAttribute('data-plog', !small);
  side.hidden = small;
  (small ? wall : side).append(box);
  fitLog(box);
  showFiles(box, deps.store());
  const log = box.querySelector('.project-log');
  if (log) log.scrollTop = kept;
  if (typing) bar.querySelector('.log-words')?.focus();
}
