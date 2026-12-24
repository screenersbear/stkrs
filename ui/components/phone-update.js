// The phone's home-screen app stays in memory for days, so after an update it kept running the old code (Starky,
// 2026-12-21: More "still opens up a bigger box"). Each time it comes back to the front it asks GitHub Pages which
// build is live (version.txt) and reloads itself when that changed and no note or box is open.
import { boxBusy, shouldReload, versionOf } from '../logic/phone-update.mjs';

const ask = () => fetch('version.txt', { cache: 'no-store' }).then((res) => (res.ok ? res.text() : '')).then(versionOf).catch(() => '');

const busy = () => {
  const typing = document.activeElement?.matches?.('input, textarea, [contenteditable]');
  const root = document.documentElement;
  const words = [...document.querySelectorAll('.jot-box textarea')].map((box) => box.value); // the title and the body
  return root.classList.contains('sheet-open') || !!typing
    || boxBusy({ open: 'composing' in root.dataset, words, files: document.getElementById('jot-picked').children.length });
};

export const watchUpdates = async () => {
  let seen = await ask();
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible') return;
    const now = await ask();
    if (shouldReload({ seen, now, busy: busy() })) location.reload();
    else if (!seen) seen = now; // busy: keep the old name, so the next return reloads
  });
};
