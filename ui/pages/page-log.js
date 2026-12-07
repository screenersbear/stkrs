// A page's log, pressed (ui/logic/log-html.mjs draws it, ui/logic/page-log.mjs keeps it in the page's own file).
// "Add an update": type and press Return (Shift-Return for a new line) or the plus; the clip adds photos or files.
// An update's words keep as he leaves its box. Remove asks twice, like Bin; its date never changes.
// ctx: { get() -> the page now, keep(next, said) -> saves and draws again, quiet(next, said) -> saves without drawing,
// flush() -> keeps what is being typed in the writing, store(), now() -> Date, view, paint(), say(why) }
import { addUpdate, dropUpdate, editUpdate, logFiles } from '../logic/page-log.mjs';
import { chipsHtml } from '../logic/ask-html.mjs';
import { storeFiles } from '../components/attach.js';

export function wireLog(root, ctx) {
  let picked = [];
  const showPicked = () => { const box = root.querySelector('.log-picked'); if (box) box.innerHTML = chipsHtml(picked.map((f) => f.name)); };

  async function keepUpdate(form) {
    const field = form.querySelector('.log-words');
    const words = field.value;
    if (!words.trim() && !picked.length) { field.focus(); return; }
    await ctx.flush();
    const page = ctx.get();
    const files = picked.length ? await storeFiles(page, picked, ctx.store(), ctx.say, logFiles(page.text)) : [];
    picked = [];
    const text = addUpdate(page.text, { words, files }, ctx.now());
    if (text === page.text) return;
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
    if (ctx.view.logArmed !== index) { ctx.view.logArmed = index; return ctx.paint(); } // Sure? first, like Bin
    ctx.view.logArmed = -1;
    await ctx.flush();
    const page = ctx.get();
    return ctx.keep({ ...page, text: dropUpdate(page.text, index), changed: ctx.now().toISOString() }, 'Update removed.');
  });
}
