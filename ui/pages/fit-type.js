// A big card title must fit its card (Starky, 2026-12-06): when one long word would run past the edge, or the words
// run past three lines, it steps down a size (ui/logic/note-type.mjs) until it fits. Runs each time the cards are
// packed, from the size the note asked for, so a wider window can give a title its big size back.
import { smallerSize } from '../logic/note-type.mjs';

const overflows = (box) => box.scrollWidth > box.clientWidth + 1 || box.scrollHeight > box.clientHeight + 1;

export function fitTitle(card) {
  const title = card.querySelector('.card-title[data-want]');
  const open = title?.querySelector('.card-open');
  if (!open) return;
  title.dataset.size = title.dataset.want;
  while (title.dataset.size && overflows(open)) title.dataset.size = smallerSize(title.dataset.size);
  if (!title.dataset.size) title.removeAttribute('data-size');
}
