// Puts the text size on the page and keeps it on this device (ui/logic/text-size.mjs says what it means).
import { sizeOf } from '../logic/text-size.mjs';

const KEY = 'stkrs-text-size';
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

export const textSize = (mode) => sizeOf(read(), mode);

export function showTextSize(mode) {
  document.documentElement.style.setProperty('--plus', `${textSize(mode)}px`);
}

export function keepTextSize(value, mode) {
  try { localStorage.setItem(KEY, String(sizeOf(value, mode))); } catch { /* private window: it still changes now */ }
  document.documentElement.style.setProperty('--plus', `${sizeOf(value, mode)}px`);
  dispatchEvent(new Event('stkrs-text-size')); // the wall fits its big titles again at the new size
}
