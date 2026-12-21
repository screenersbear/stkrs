// "Add an update" from the wall (handoff item 8B; Starky said yes, 2026-12-07): the ring plus on a page's card opens a
// small line right there, with the clip, without opening the page. Return or the plus keeps it (onKeep), Escape or an
// empty line closes it. A press anywhere else on the card still opens the page (ui/pages/wall.js).
// Starky, 2026-12-21: its words had been cut off and it hid itself while he waited or typed. The box now takes the
// line's whole width and grows to fit its hint or his words, the clip and plus under it; and the wall, drawn again on
// a sync, moves the open line (his words, the keyboard) into the new card (`data-for`, ui/pages/wall.js).
import { cardLogFormHtml } from '../logic/log-html.mjs';
import { chipsHtml } from '../logic/ask-html.mjs';

export function openCardLog(card, onKeep) {
  if (card.querySelector('.card-log')) return card.querySelector('.card-log-words').focus();
  card.insertAdjacentHTML('beforeend', cardLogFormHtml());
  const form = card.querySelector('.card-log');
  const words = form.querySelector('.card-log-words');
  const pick = form.querySelector('.card-log-pick');
  form.dataset.for = card.dataset.id;
  let picked = [];
  const show = () => { form.querySelector('.log-picked').innerHTML = chipsHtml(picked.map((f) => f.name)); };
  const close = () => form.remove();
  const keep = async () => {
    if (!words.value.trim() && !picked.length) return close();
    const files = picked;
    const text = words.value;
    close();
    return onKeep(card.dataset.id, text, files);
  };
  form.addEventListener('submit', (event) => { event.preventDefault(); keep(); });
  form.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { event.stopPropagation(); close(); }
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.target === words) { event.preventDefault(); keep(); }
  });
  form.addEventListener('click', (event) => {
    if (event.target.closest('[data-card-log="clip"]')) pick.click();
    const off = event.target.closest('[data-unpick]');
    if (off) { picked = picked.filter((_, i) => i !== Number(off.dataset.unpick)); show(); }
  });
  words.addEventListener('input', () => fit(words));
  pick.addEventListener('change', () => { picked = [...picked, ...pick.files]; pick.value = ''; show(); });
  words.focus();
  return fit(words);
}

// Sized to what it shows: his words, or the hint while it is empty (the hint wraps too, so it is measured as words).
function fit(box) {
  const typed = box.value;
  if (!typed) box.value = box.placeholder;
  box.style.height = 'auto';
  box.style.height = `${box.scrollHeight}px`;
  if (!typed) box.value = '';
}
