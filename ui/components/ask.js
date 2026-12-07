// The popup in the middle of the screen (ui/logic/ask-html.mjs): asks one thing and waits. Gives a Promise of
// { ok, text }: ok when he pressed the yes button (or Command/Control-Return in the box, or Return in a one-line
// box), text what he typed.
// Escape, Not now or a press beside it answer no. It sits over everything, the open note too.
import { askHtml } from '../logic/ask-html.mjs';

// onShow(el) runs once the popup is on screen (to put a photo in it).
export function ask(options, { onShow } = {}) {
  return new Promise((answer) => {
    const back = document.createElement('div');
    back.className = 'ask-back';
    back.innerHTML = askHtml(options);
    document.body.append(back);
    onShow?.(back);
    const box = back.querySelector('#ask-text');
    const before = document.activeElement;
    const done = (ok) => {
      document.removeEventListener('keydown', onKey, true);
      back.remove();
      before?.focus?.({ preventScroll: true });
      answer({ ok, text: box ? box.value.trim() : '' });
    };
    // Caught before the open note sees it, so Escape closes only the popup.
    function onKey(event) {
      if (event.key === 'Escape') { event.stopImmediatePropagation(); event.preventDefault(); done(false); }
      const oneLine = event.target === box && box.dataset.oneLine !== undefined && !event.shiftKey && !event.isComposing;
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey || oneLine)) { event.preventDefault(); done(true); }
    }
    document.addEventListener('keydown', onKey, true);
    back.addEventListener('click', (event) => {
      if (event.target === back) return done(false);
      const hit = event.target.closest('[data-ask]');
      if (hit) done(hit.dataset.ask === 'yes');
      return undefined;
    });
    (box ?? back.querySelector('[data-ask="yes"]')).focus();
    if (box) box.setSelectionRange(box.value.length, box.value.length);
  });
}
