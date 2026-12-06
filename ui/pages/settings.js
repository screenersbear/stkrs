// Options: the shelves, pairing the phone, the notes folder, bringing in Keep, Mother, the key to the dots.
// ctx: { store, mode, scraps() -> the scraps now, importKeep(files), refresh() }
import { openSheet } from '../components/sheet.js';
import { toast } from '../components/toast.js';
import { macSettingsHtml, phoneSettingsHtml } from '../logic/settings-html.mjs';
import { readPair, looksLikeKey, DATA_REPO } from '../logic/pair.mjs';
import { forgetConfig, saveConfig } from '../data/phone-store.js';
import { isKeepFile } from '../logic/keep-import.mjs';
import { openHow } from './how.js';

async function qrSvg(link) {
  const { default: qrcode } = await import('../vendor/qrcode.js');
  const q = qrcode(0, 'M');
  q.addData(link);
  q.make();
  return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
}

export async function openSettings(ctx) {
  const mac = ctx.mode !== 'phone';
  const hello = mac ? await ctx.store.hello() : {};
  const state = { folder: hello.folder ?? '', mother: !!hello.mother, line: ctx.store.status(), pairLink: '', pairError: '', qr: '' };
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const html = () => (mac ? macSettingsHtml({ ...state, scraps: ctx.scraps() }) : phoneSettingsHtml({ scraps: ctx.scraps(), paired: ctx.store.paired(), line: ctx.store.status(), standalone }));
  // Closing Options shows the wall as it is now (notes brought in from Keep while it was open included).
  const sheet = openSheet({ html: html(), label: 'Options', onClose: () => ctx.refresh?.() });
  const paint = () => { sheet.el.innerHTML = html(); };

  sheet.el.addEventListener('change', async (event) => {
    if (event.target.id !== 'keep-files') return;
    const chosen = [...event.target.files];
    const notes = chosen.filter((f) => isKeepFile(f.name));
    event.target.value = '';
    if (chosen.length && !notes.length) return toast('None of those were Keep notes. Choose the .json files from the Keep folder.', true);
    toast(`Reading ${notes.length} Keep ${notes.length === 1 ? 'note' : 'notes'}...`);
    const files = await Promise.all(notes.map(async (f) => ({ name: f.name, text: await f.text() })));
    await ctx.importKeep(files);
  });

  sheet.el.addEventListener('submit', async (event) => {
    event.preventDefault();
    const value = event.target.querySelector('input').value.trim();
    if (event.target.dataset.own === 'key') {
      const got = await ctx.store.pair(value);
      if (got.ok) { state.pairLink = got.link; state.pairError = ''; state.qr = await qrSvg(got.link); toast('Key checked. Scan the code with your phone.'); }
      else { state.pairError = got.error; toast(got.error, true); }
      return paint();
    }
    if (event.target.dataset.own === 'link') {
      const found = readPair(value.slice(value.indexOf('#'))) ?? (looksLikeKey(value) ? { key: value, repo: DATA_REPO } : null);
      if (!found) return toast('That is not a STKRS link. Copy it again from your Mac.', true);
      saveConfig(found);
      paint();
      toast('Paired. Your scraps go to your Mac from now on.');
      ctx.store.lookNow();
    }
  });

  sheet.el.addEventListener('click', async (event) => {
    const hit = event.target.closest('button');
    const act = hit?.dataset.act;
    if (!act) return;
    if (act === 'close') return sheet.close();
    if (act === 'how') { sheet.close(true); return openHow(); }
    if (act === 'new-key') { await ctx.store.open('new-key'); return toast('GitHub is opening in your browser.'); }
    if (act === 'folder') { await ctx.store.open('folder'); return toast('Opening the notes folder.'); }
    if (act === 'copy-link') {
      try { await navigator.clipboard.writeText(state.pairLink); toast('Copied. Paste it in Safari on your phone (your Mac and phone share a clipboard).'); }
      catch { toast('Could not copy here. Scan the code instead.', true); }
      return;
    }
    if (act === 'sync') { toast('Syncing…'); await ctx.store.lookNow(); paint(); return toast(ctx.store.status()); }
    if (act === 'forget') { forgetConfig(); paint(); return toast('Unpaired. Scraps stay on this phone until you pair it again.'); }
  });
  return sheet;
}
