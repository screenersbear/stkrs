// A sheet: one scrap or Options. On the Mac it slides in over the wall from the right; on a phone it is the
// whole screen. Escape, the back button or a press beside it closes it. One at a time. inside: an element to dock it in
// instead (a project's notebook on the Mac, handoff 9B): no shade behind it, and the rest of the page stays usable.
import { boxFit } from '../logic/jot.mjs';

let current = null;

// A full phone sheet ends where the keyboard starts (the part visualViewport leaves), so the words being written stay
// in sight; the buttons step aside while the keyboard is up (data-keys). Every sheet hears "fit" when the screen
// changes, so an open note can size its words again (Starky, 2026-12-16).
function followScreen(el, phone) {
  const view = window.visualViewport;
  const fit = () => {
    if (phone) {
      const at = boxFit({ inner: innerHeight, height: view ? view.height : innerHeight, top: view ? view.offsetTop : 0 });
      el.style.setProperty('--sheet-h', `${at.height}px`);
      el.style.setProperty('--sheet-t', `${at.top}px`);
      el.toggleAttribute('data-keys', at.keys);
      if (!at.keys && scrollY) scrollTo(0, 0); // the keyboard went down: put back any scroll it left behind
    }
    el.dispatchEvent(new Event('fit'));
  };
  const later = () => setTimeout(fit, 300); // iOS reports the keyboard leaving a moment late
  view?.addEventListener('resize', fit);
  view?.addEventListener('scroll', fit);
  addEventListener('resize', fit);
  el.addEventListener('focusout', later);
  if (phone) fit();
  return () => { view?.removeEventListener('resize', fit); view?.removeEventListener('scroll', fit); removeEventListener('resize', fit); };
}

// Gives { el, body, close }. onClose runs once, after it is gone.
export function openSheet({ html, wide = false, label = 'Scrap', onClose = () => {}, inside = null }) {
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
  const onKey = (event) => { if (event.key === 'Escape') close(); };
  function close(now = false) {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey);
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
