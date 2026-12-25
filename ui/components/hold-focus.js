// Keeps the keyboard in the popup or sheet that is open (2026-12-24: Tab walked out to the wall behind it): Tab goes round
// its own buttons and boxes, and when it closes the focus goes back to what opened it. Which one is next is worked out
// in ui/logic/focus-ring.mjs.
import { tabTo } from '../logic/focus-ring.mjs';

const CAN = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select, summary, [contenteditable="true"], [tabindex="0"]';
const held = []; // the open ones, the newest last: only that one holds Tab
let waiting = null; // what opened the one that has just made way for another: the focus goes back there in the end

// el: the popup. Gives letGo(back = true): back false leaves the focus where it is (another opens in its place).
export function holdFocus(el) {
  const before = waiting?.isConnected ? waiting : document.activeElement;
  waiting = null;
  const onKey = (event) => {
    if (event.key !== 'Tab' || event.defaultPrevented || held[held.length - 1] !== el) return;
    const all = [...el.querySelectorAll(CAN)].filter((one) => one.getClientRects().length);
    const to = tabTo(all.length, all.indexOf(document.activeElement), event.shiftKey);
    if (to < 0) return;
    event.preventDefault();
    all[to].focus();
  };
  held.push(el);
  document.addEventListener('keydown', onKey);
  return (back = true) => {
    document.removeEventListener('keydown', onKey);
    held.splice(held.indexOf(el), 1);
    if (!back) { waiting = before; return; }
    if (el.matches('.sheet') && before?.matches?.('input, textarea') && document.documentElement.classList.contains('phone')) return; // a note closed: the green box would bring the keyboard up
    // The card that opened it may have been drawn again meanwhile: the same note's card then.
    const id = before?.closest?.('[data-id]')?.dataset.id;
    const again = before?.isConnected ? before : id && document.querySelector(`[data-id="${CSS.escape(id)}"] .card-open`);
    if (again && again !== document.body) again.focus({ preventScroll: true });
  };
}
