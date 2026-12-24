// A sheet: one scrap or Options. On the Mac it is a popup in the middle, over the wall; on a phone it is the
// whole screen. Escape, the back button or a press beside it closes it. One at a time. inside: an element to dock it in
// instead (a project's notebook on the Mac, handoff 9B): no shade behind it, and the rest of the page stays usable.
import { boxFit, revealBy } from '../logic/jot.mjs';
import { holdFocus } from './hold-focus.js';

let current = null;

// A full phone sheet ends where the keyboard starts (the part visualViewport leaves), so the words being written stay
// in sight; the buttons step aside while the keyboard is up (data-keys). Every sheet hears "fit" when the screen
// changes, so an open note can size its words again (Starky, 2026-12-16). While the keyboard is up the page itself
// never scrolls: iPhone scrolling it to show the line being typed carried the sheet up off the screen, leaving an empty
// band above the keyboard, and made a new bullet at the foot jump up and down. The sheet keeps that line in sight
// itself instead (Starky, 2026-12-20).
function followScreen(el, phone) {
  const view = window.visualViewport;
  const fit = () => {
    if (phone) {
      const moved = scrollY > 0;
      if (moved) scrollTo(0, 0); // the screen is back at its top now, whatever visualViewport still reports
      const at = boxFit({ inner: innerHeight, height: view ? view.height : innerHeight, top: view && !moved ? view.offsetTop : 0 });
      el.style.setProperty('--sheet-h', `${at.height}px`);
      el.style.setProperty('--sheet-t', `${at.top}px`);
      el.toggleAttribute('data-keys', at.keys);
      if (at.keys) requestAnimationFrame(() => reveal(el));
    }
    el.dispatchEvent(new Event('fit'));
  };
  const later = () => setTimeout(fit, 300); // iOS reports the keyboard leaving a moment late
  view?.addEventListener('resize', fit);
  view?.addEventListener('scroll', fit);
  addEventListener('resize', fit);
  el.addEventListener('focusout', later);
  const show = () => requestAnimationFrame(() => reveal(el));
  if (phone) { fit(); el.addEventListener('input', show); document.addEventListener('selectionchange', show); }
  return () => { view?.removeEventListener('resize', fit); view?.removeEventListener('scroll', fit); removeEventListener('resize', fit); document.removeEventListener('selectionchange', show); };
}

// Where the line being typed is on screen: the caret's own box, or for an empty line or a text box its whole field.
function caretBox(el) {
  const field = document.activeElement;
  if (!field || !el.contains(field)) return null;
  if (field.tagName === 'TEXTAREA' || field.tagName === 'INPUT') {
    if (field.selectionEnd < field.value.length) return null; // only the end is known without measuring every line
    const r = field.getBoundingClientRect();
    return { top: Math.max(r.top, r.bottom - 34), bottom: r.bottom };
  }
  const sel = getSelection();
  if (!sel?.rangeCount) return null;
  const range = sel.getRangeAt(0);
  const r = range.getClientRects()[0] ?? range.getBoundingClientRect();
  if (r.height) return r;
  const node = sel.focusNode?.nodeType === 1 ? sel.focusNode : sel.focusNode?.parentElement;
  return node && el.contains(node) ? node.getBoundingClientRect() : null;
}

// Scrolls the sheet's body so the line being typed stays in sight above the keyboard.
function reveal(el) {
  if (!el.hasAttribute('data-keys')) return;
  const body = el.querySelector('.sheet-body');
  const at = body && caretBox(el);
  if (!at) return;
  const box = body.getBoundingClientRect();
  body.scrollTop += revealBy({ top: at.top, bottom: at.bottom, boxTop: box.top, boxBottom: box.bottom, margin: 16 });
}

// Gives { el, body, close }. onClose runs once, after it is gone.
export function openSheet({ html, wide = false, label = 'Note', onClose = () => {}, inside = null }) {
  current?.close(true);
  const root = inside ?? document.getElementById('sheet-root');
  const back = document.createElement('div');
  back.className = 'sheet-back';
  const el = document.createElement('section');
  el.className = `sheet${wide ? ' wide' : ''}${inside ? ' docked' : ''}`;
  el.setAttribute('role', inside ? 'region' : 'dialog');
  if (!inside) el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', label);
  el.innerHTML = html;
  if (inside) root.append(el); else root.append(back, el);
  document.documentElement.classList.add('sheet-open');
  document.documentElement.classList.toggle('sheet-docked', !!inside); // an iPad holds the wall still only for a full one
  requestAnimationFrame(() => { back.classList.add('show'); el.classList.add('show'); });
  const unfollow = followScreen(el, !inside && document.documentElement.classList.contains('phone'));
  let closed = false;
  // Escape folds what is open inside the note first (Color, Move, More, the phases), then closes the note. A popup over it
  // takes its own Escape.
  const onKey = (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    if (el.dispatchEvent(new CustomEvent('stepback', { cancelable: true }))) close();
  };
  const letGo = inside ? () => {} : holdFocus(el); // Tab stays in the sheet, and closing gives the focus back
  function close(now = false) {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey);
    letGo(!now);
    unfollow();
    if (current === sheet) { current = null; document.documentElement.classList.remove('sheet-open', 'sheet-docked'); }
    back.classList.remove('show');
    el.classList.remove('show');
    const gone = () => { back.remove(); el.remove(); };
    if (now) gone(); else setTimeout(gone, 200);
    onClose();
  }
  back.addEventListener('click', () => close());
  document.addEventListener('keydown', onKey);
  const sheet = { el, body: el, close, docked: !!inside, setWide: (on) => el.classList.toggle('wide', !!on) };
  current = sheet;
  return sheet;
}

export const sheetOpen = () => !!current;
// The sheet open now, docked or not (null for none): the notebook closes a docked one when it leaves.
export const openNow = () => current;
