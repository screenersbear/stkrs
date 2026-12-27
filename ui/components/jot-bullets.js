// BULLETS IN THE GREEN BOX, on a plain note (Starky, 2026-12-27: "bullet point should be there for regular notes"). The
// ring beside the paperclip puts a dot before the lines the caret touches, or takes it off; Return carries the dots on
// and leaves them on an empty one; Backspace just after a dot takes it away. The lines work as on a page
// (ui/logic/page-lines.mjs); the dots are kept as "- " (bulletsKept in ui/logic/jot.mjs). Loaded once he is in the box.
import { bulletBack, bulletReturn, bulletTool } from '../logic/jot-bullets.mjs';

// on(): whether the box holds a plain note now. Gives the press of the ring.
export function wireBullets(box, on) {
  const show = (next) => {
    box.value = next.value;
    box.focus();
    box.setSelectionRange(next.start, next.end);
    box.dispatchEvent(new Event('input', { bubbles: true })); // the draft hears it
  };
  box.addEventListener('keydown', (event) => {
    if (!on() || event.isComposing || event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) return;
    const change = { Enter: bulletReturn, Backspace: bulletBack }[event.key];
    const next = change?.(box.value, box.selectionStart, box.selectionEnd);
    if (!next) return;
    event.preventDefault();
    show(next);
  });
  return () => show(bulletTool(box.value, box.selectionStart, box.selectionEnd));
}
