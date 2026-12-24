// The Bin's sheet, opened from Options (ui/logic/bin-html.mjs draws it). Loaded only when it is opened.
// ctx: { bin(), restore(scraps), erase(id) } from ui/data/notes.js
import { openSheet } from '../components/sheet.js';
import { ask } from '../components/ask.js';
import { toast } from '../components/toast.js';
import { binHtml, emptyAsk } from '../logic/bin-html.mjs';

export function openBin(ctx, onClose) {
  const sheet = openSheet({ html: binHtml(ctx.bin(), Date.now()), label: 'Bin', onClose });
  const paint = () => { sheet.el.innerHTML = binHtml(ctx.bin(), Date.now()); };
  sheet.el.addEventListener('click', async (event) => {
    const hit = event.target.closest('button');
    if (!hit) return undefined;
    if (hit.dataset.act === 'close') return sheet.close();
    try {
      if (hit.dataset.binBack) {
        await ctx.restore(ctx.bin().filter((s) => s.id === hit.dataset.binBack));
        toast('Put back where it was.');
      }
      if (hit.dataset.act === 'empty-bin') {
        const gone = [...ctx.bin()];
        if (!(await ask(emptyAsk(gone.length))).ok) return undefined;
        for (const s of gone) await ctx.erase(s.id);
        toast('The Bin is empty.');
      }
    } catch (error) { toast(error.message, true); }
    return paint();
  });
  return sheet;
}
