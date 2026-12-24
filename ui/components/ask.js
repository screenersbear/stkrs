// The popup in the middle of the screen (ui/logic/ask-html.mjs): asks one thing and waits. Gives a Promise of
// { ok, text, picked, files, pick }: ok when he pressed the yes button (or Command/Control-Return in the box, or Return in a
// one-line box), text what he typed, picked the ids of the rings he ticked, files the photos and files he added, pick the id of
// the big choice he pressed (ok too).
// Escape, Not now or a press beside it answer no. It sits over everything, the open note too.
import { askHtml, chipsHtml } from '../logic/ask-html.mjs';
import { holdFocus } from './hold-focus.js';

// onShow(el) runs once the popup is on screen (to put a photo in it).
export function ask(options, { onShow } = {}) {
  return new Promise((answer) => {
    const back = document.createElement('div');
    back.className = 'ask-back';
    back.innerHTML = askHtml(options);
    document.body.append(back);
    onShow?.(back);
    const box = back.querySelector('#ask-text');
    const filePick = back.querySelector('.ask-file-pick');
    const chips = back.querySelector('.ask-chips');
    let files = [];
    const showChips = () => { chips.innerHTML = chipsHtml(files.map((f) => f.name)); };
    const letGo = holdFocus(back);
    const needed = () => { // says what is missing (2026-12-24: the button did nothing, without a word)
      if (!back.querySelector('.field-error')) box.insertAdjacentHTML('afterend', '<p class="field-error" role="alert">Type a name first.</p>');
      box.focus();
    };
    const done = (ok, pick = '') => {
      if (ok && box?.dataset.need !== undefined && !box.value.trim()) return needed(); // it asks for a name: not without one
      document.removeEventListener('keydown', onKey, true);
      const picked = [...back.querySelectorAll('[data-choice][aria-pressed="true"]')].map((el) => el.dataset.choice);
      back.remove();
      letGo();
      return answer({ ok, text: box ? box.value.trim() : '', picked, files, pick });
    };
    // Caught before the open note sees it, so Escape closes only the popup.
    function onKey(event) {
      if (event.key === 'Escape') { event.stopImmediatePropagation(); event.preventDefault(); done(false); }
      const oneLine = event.target === box && box.dataset.oneLine !== undefined && !event.shiftKey && !event.isComposing;
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey || oneLine)) { event.preventDefault(); done(true); }
    }
    document.addEventListener('keydown', onKey, true);
    filePick?.addEventListener('change', () => { files = [...files, ...filePick.files]; filePick.value = ''; showChips(); });
    back.addEventListener('click', (event) => {
      if (event.target === back) return done(false);
      const way = event.target.closest('[data-ask-pick]');
      if (way) return done(true, way.dataset.askPick);
      const ring = event.target.closest('[data-choice]');
      if (ring) return ring.setAttribute('aria-pressed', String(ring.getAttribute('aria-pressed') !== 'true'));
      const name = event.target.closest('[data-fill]');
      if (name && box) { box.value = name.dataset.fill; return box.focus(); }
      if (event.target.closest('[data-ask-file]')) return filePick.click();
      const off = event.target.closest('[data-unpick]');
      if (off) { files = files.filter((_, i) => i !== Number(off.dataset.unpick)); return showChips(); }
      const hit = event.target.closest('[data-ask]');
      if (hit) done(hit.dataset.ask === 'yes');
      return undefined;
    });
    // With rings to tick, the first ring has the focus (so the phone's keyboard does not cover them); otherwise the box.
    const first = back.querySelector('[data-choice], [data-ask-pick]') ?? box ?? back.querySelector('[data-ask]');
    first.focus();
    if (first === box) box.setSelectionRange(box.value.length, box.value.length);
  });
}
