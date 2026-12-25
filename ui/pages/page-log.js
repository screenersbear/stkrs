// A page's log, pressed (ui/logic/log-html.mjs draws it, ui/logic/page-log.mjs keeps it in the page's own file).
// "Add an update": type and press Return (Shift-Return for a new line) or the plus; the clip adds photos or files.
// An update's words keep as he leaves its box (the app's own lines too); its date never changes. The x asks in the
// popup in the middle of the screen before the update goes (his rule: anything that needs a yes asks there).
// ctx: { get() -> the page now, ready(page) -> the page an update can go on (scrap.js), keep(next, said) -> saves and draws again, quiet(next, said) -> saves without drawing,
// flush() -> keeps what is being typed in the writing, store(), now() -> Date, say(why), stage() -> the stage a project's own update is in (29) }
import { addUpdate, dropUpdate, editUpdate, logFiles } from '../logic/page-log.mjs';
import { chipsHtml } from '../logic/ask-html.mjs';
import { storeFiles } from '../components/attach.js';
import { ask } from '../components/ask.js';

// Every update shows whole (Starky, 2026-12-12: one was cut off). Each box is sized to its words when drawn, and again
// whenever the log changes width (the popup opening, the window resized) or the font arrives, since a narrower column
// wraps the same words onto more lines.
const fitBox = (field) => { field.style.height = 'auto'; field.style.height = `${field.scrollHeight}px`; };
export const fitLog = (root) => root.querySelectorAll('.log-text, .log-words').forEach(fitBox);
function keepFitted(root) {
  let width = -1;
  const again = () => requestAnimationFrame(() => fitLog(root)); // a frame later, so a resize never loops
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(([seen]) => { const w = Math.round(seen.contentRect.width); if (w !== width) { width = w; again(); } }).observe(root);
  }
  document.fonts?.ready.then(again);
}

export function wireLog(root, ctx) {
  root.dataset.logReady = ''; // the log takes presses from here on
  keepFitted(root);
  let picked = [];
  const showPicked = () => { const box = root.querySelector('.log-picked'); if (box) box.innerHTML = chipsHtml(picked.map((f) => f.name)); };
  // The page draws itself again (a change from the phone, a stage moved): the files he picked come back with it.
  if (typeof MutationObserver === 'function') {
    new MutationObserver(() => { if (picked.length && !root.querySelector('.log-picked')?.childElementCount) showPicked(); }).observe(root, { childList: true });
  }

  async function keepUpdate(form) {
    const field = form.querySelector('.log-words');
    const words = field.value;
    if (!words.trim() && !picked.length) { field.focus(); return; }
    await ctx.flush();
    const page = ctx.ready ? ctx.ready(ctx.get()) : ctx.get(); // a phase with no line in the log gets one first
    const files = picked.length ? await storeFiles(page, picked, ctx.store(), ctx.say, logFiles(page.text)) : [];
    picked = [];
    const text = addUpdate(page.text, { words, files, stage: ctx.stage?.() }, ctx.now());
    if (text === page.text) return;
    ctx.sent?.(); // no longer waiting (ui/components/log-draft.js)
    await ctx.keep({ ...page, text, changed: ctx.now().toISOString() }, 'Update kept.');
    root.querySelector('.log-words')?.focus();
  }

  root.addEventListener('submit', (event) => {
    if (!event.target.matches('.log-add')) return;
    event.preventDefault();
    keepUpdate(event.target);
  });
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    if (event.target.matches?.('.log-words')) { event.preventDefault(); keepUpdate(event.target.closest('form')); }
    if (event.target.matches?.('.log-text')) { event.preventDefault(); event.target.blur(); }
  });
  root.addEventListener('change', async (event) => {
    if (event.target.matches('.log-file-pick')) {
      picked = [...picked, ...event.target.files];
      event.target.value = '';
      return showPicked();
    }
    if (!event.target.matches('.log-text')) return undefined;
    const page = ctx.get();
    const text = editUpdate(page.text, Number(event.target.dataset.entry), event.target.value);
    if (text === page.text) return undefined;
    return ctx.quiet({ ...page, text, changed: ctx.now().toISOString() }, 'Update kept.');
  });
  root.addEventListener('click', async (event) => {
    const unpick = event.target.closest('.log-picked [data-unpick]');
    if (unpick) { picked = picked.filter((_, i) => i !== Number(unpick.dataset.unpick)); return showPicked(); }
    const hit = event.target.closest('[data-log]');
    if (!hit) return undefined;
    if (hit.dataset.log === 'clip') return root.querySelector('.log-file-pick')?.click();
    const index = Number(hit.dataset.entry);
    const sure = await ask({ title: 'Remove this update?', words: 'It comes off the log for good. The rest of the page stays.', yes: 'Remove', no: 'Keep it' });
    if (!sure.ok) return undefined;
    await ctx.flush();
    const page = ctx.get();
    return ctx.keep({ ...page, text: dropUpdate(page.text, index), changed: ctx.now().toISOString() }, 'Update removed.');
  });
}
