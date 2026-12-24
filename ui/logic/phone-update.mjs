// Which build of the phone site is live, and whether the phone's app should reload to get it (Starky, 2026-12-21:
// his home-screen app kept the old More box after an update, because it stays in memory for days).

// The build name from version.txt (tools/build-site.mjs writes it): one short word, else '' (an error page, nothing).
export const versionOf = (text) => {
  const word = typeof text === 'string' ? text.trim() : '';
  return /^[\w.-]{1,80}$/.test(word) ? word : '';
};

// Reload only when both builds are known, they differ, and he is not in the middle of something.
export const shouldReload = ({ seen, now, busy } = {}) => !!seen && !!now && seen !== now && !busy;

// Is the jot box holding something a reload would take from under him: words in the open box, or photos picked for a
// note not kept yet (those are in no draft, so they count with the box shut too)?
export const boxBusy = ({ open = false, words = [], files = 0 } = {}) => files > 0 || (open && words.some((w) => String(w ?? '').trim() !== ''));
