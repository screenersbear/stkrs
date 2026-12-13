// Hide or show the left column on the Mac (the rings and shelves; Starky, 2026-12-13: "can we also make the sidebar
// able to be hidden?"). A ring button in the top bar; the choice is kept on this device. The phone has no left column.
import { icon } from '../logic/icons.mjs';

const KEY = 'stkrs-side-hidden';
const root = document.documentElement;

function remembered() {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}
function remember(hidden) {
  try { localStorage.setItem(KEY, hidden ? '1' : '0'); } catch { /* only a convenience */ }
}

// btn: the top bar's button. onChange(): draws the wall again at its new width.
export function wireSideToggle(btn, onChange) {
  btn.innerHTML = icon('sidebar');
  const show = (hidden) => {
    root.toggleAttribute('data-side-hidden', hidden);
    btn.setAttribute('aria-pressed', String(hidden));
    btn.setAttribute('aria-label', hidden ? 'Show the sidebar' : 'Hide the sidebar');
  };
  show(remembered());
  btn.addEventListener('click', () => {
    const hidden = !root.hasAttribute('data-side-hidden');
    remember(hidden);
    show(hidden);
    onChange();
  });
}
