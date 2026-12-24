// Options: the shelves, pairing the phone, the notes folder, bringing in Keep, Mother, the key to the dots.
// ctx: { store, mode, scraps() -> the scraps now, refresh(), onArchive(), onReview() }
import { openSheet, sheetOpen } from '../components/sheet.js';
import { toast } from '../components/toast.js';
import { macSettingsHtml, phoneSettingsHtml } from '../logic/settings-html.mjs';
import { readPair, looksLikeKey, DATA_REPO } from '../logic/pair.mjs';
import { forgetConfig, saveConfig } from '../data/pairing.js';
import { openHow } from './how.js';
import { defaultSize } from '../logic/text-size.mjs';
import { keepTextSize, textSize } from '../components/text-size.js';
import { REVIEW_LAST_KEY, reviewDue } from '../logic/became.mjs';

// The weekly review of old notes (ui/pages/review.js, loaded only when it is needed). ctx: as review.js says.
const review = (run) => import('./review.js').then(run);
export const openReviewNow = (ctx) => review((m) => m.openReview(ctx));
// Once a week, as STKRS opens or comes back to the front, unless something is open over the wall.
export function weeklyReview(ctx) {
  let last = '';
  try { last = localStorage.getItem(REVIEW_LAST_KEY) ?? ''; } catch { /* a private window: it asks each time */ }
  const busy = document.hidden || sheetOpen() || document.querySelector('.ask-back');
  if (!busy && reviewDue({ last, now: Date.now(), automated: navigator.webdriver === true })) review((m) => m.weekly(ctx));
}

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
  const state = { machine: hello.machine ?? 'mac', folder: hello.folder ?? '', mother: !!hello.mother, line: ctx.store.status(), pairLink: '', pairError: '', qr: '' };
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const { settingsPart } = await import('./review.js'); // the weekly review's part, loaded with Options
  const review = () => settingsPart(ctx.scraps());
  const html = () => (mac ? macSettingsHtml({ ...state, scraps: ctx.scraps(), textSize: textSize(ctx.mode), review: review(), bin: ctx.bin() })
    : phoneSettingsHtml({ scraps: ctx.scraps(), paired: ctx.store.paired(), line: ctx.store.status(), standalone, textSize: textSize(ctx.mode), review: review(), bin: ctx.bin() }));
  // Closing Options shows the wall as it is now.
  const sheet = openSheet({ html: html(), label: 'Options', onClose: () => ctx.refresh?.() });
  const paint = () => { sheet.el.innerHTML = html(); };

  // The Text size slider changes the whole app as it moves; letting go shows or hides Usual size.
  sheet.el.addEventListener('input', (event) => { if (event.target.id === 'text-size') keepTextSize(event.target.value, ctx.mode); });
  sheet.el.addEventListener('change', (event) => { if (event.target.id === 'text-size') { paint(); sheet.el.querySelector('#text-size')?.focus(); } });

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
      toast('Paired. Your notes go to your Mac from now on.');
      ctx.store.lookNow();
    }
  });

  sheet.el.addEventListener('click', async (event) => {
    const hit = event.target.closest('button');
    const act = hit?.dataset.act;
    if (!act) return;
    if (act === 'close') return sheet.close();
    if (act === 'text-usual') { keepTextSize(defaultSize(ctx.mode), ctx.mode); return paint(); }
    if (act === 'how') { sheet.close(true); return openHow(); }
    if (act === 'archive') { sheet.close(true); return ctx.onArchive?.(); }
    if (act === 'open-bin') { sheet.close(true); return import('./bin.js').then((m) => m.openBin(ctx, () => ctx.refresh?.())); }
    if (act === 'review') { sheet.close(true); return ctx.onReview?.(); }
    if (act === 'new-key') { await ctx.store.open('new-key'); return toast('GitHub is opening in your browser.'); }
    if (act === 'folder') { await ctx.store.open('folder'); return toast('Opening the notes folder.'); }
    if (act === 'copy-link') {
      try { await navigator.clipboard.writeText(state.pairLink); toast('Copied. Paste it in Safari on your phone (your Mac and phone share a clipboard).'); }
      catch { toast('Could not copy here. Scan the code instead.', true); }
      return;
    }
    if (act === 'sync') { toast('Syncing…'); await ctx.store.lookNow(); paint(); return toast(ctx.store.status()); }
    if (act === 'forget') { forgetConfig(); paint(); return toast('Unpaired. Notes stay on this device until you pair it again.'); }
  });
  return sheet;
}
