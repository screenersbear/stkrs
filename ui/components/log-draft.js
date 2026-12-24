// AN UPDATE NOT SENT YET stays with its page (2026-12-24: it was gone once the page closed or drew itself again): the
// words in "Add an update" are kept on this device as they are typed, and come back until the update is kept.
const keyOf = (id) => `stkrs-update-${id}`;
const read = (id) => { try { return localStorage.getItem(keyOf(id)) ?? ''; } catch { return ''; } };
const write = (id, words) => { try { if (words.trim()) localStorage.setItem(keyOf(id), words); else localStorage.removeItem(keyOf(id)); } catch { /* a private window */ } };

// root: the open page, or a project's Stages column. idOf(): whose updates it adds.
export function keepsUpdate(root, idOf) {
  root.addEventListener('input', (event) => { if (event.target.matches?.('.log-words')) write(idOf(), event.target.value); });
}
// Puts the waiting words back in an empty bar, after it is drawn.
export function waitingUpdate(root, id) {
  const field = root.querySelector('.log-words');
  if (field && !field.value) field.value = read(id);
}
export const updateSent = (id) => write(id, '');
