// PRESS AND HOLD ON THE WALL (Starky, 2026-12-16): a card or folder held still for HOLD_MS (or right-clicked on the
// Mac) is picked out and shows its options (ui/pages/hold-menu.js). A finger that wanders is a scroll and lets go.
// Loaded by ui/pages/wall.js on the first press on a card; the wall keeps its newest options ctx in `el.holdCtx`.
import { HOLD_MS, movedOff } from '../logic/hold-html.mjs';

// Wires the wall `el` for holds, then handles `firstEvent`, the press that loaded this code (null: it is already over).
export function wireHold(el, firstEvent) {
  let timer = 0;
  let from = null;
  const show = (card) => import('./hold-menu.js').then((m) => m.openHoldMenu(card, el.holdCtx));
  const heldCard = (target) => (target.closest('.card-log, textarea, input') ? null : target.closest('.card[data-id]'));
  const where = (event) => (event.touches ? event.touches[0] : event);
  const stop = () => { clearTimeout(timer); timer = 0; };
  const down = (event) => {
    el.justHeld = false; // a mouse let go over the options clicks the page, not the wall, so it is cleared here
    if (event.button > 0) return; // a right-click is the menu event below
    const card = heldCard(event.target);
    if (!card) return;
    stop();
    from = { x: where(event).clientX, y: where(event).clientY };
    timer = setTimeout(() => { timer = 0; el.justHeld = true; navigator.vibrate?.(12); show(card); }, HOLD_MS);
  };
  const move = (event) => { if (timer && movedOff(from, { x: where(event).clientX, y: where(event).clientY })) stop(); };
  // A right-click (and a phone's own long press) shows the same options, never the browser's menu.
  const menu = (event) => {
    const card = heldCard(event.target);
    if (!card) return;
    event.preventDefault();
    if (timer) { stop(); el.justHeld = true; }
    show(card);
  };
  if (window.PointerEvent) {
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((kind) => el.addEventListener(kind, stop));
  } else { // iOS 12: touches, no pointers
    el.addEventListener('touchstart', down, { passive: true });
    el.addEventListener('touchmove', move, { passive: true });
    ['touchend', 'touchcancel'].forEach((kind) => el.addEventListener(kind, stop));
  }
  el.addEventListener('scroll', stop, { passive: true });
  // The finger that held is let go over the options: the phone's own mouse press and click there are cancelled.
  el.addEventListener('touchend', (event) => { if (el.justHeld && event.cancelable) event.preventDefault(); });
  el.addEventListener('contextmenu', menu);
  if (firstEvent?.type === 'contextmenu') menu(firstEvent);
  else if (firstEvent) down(firstEvent);
}
