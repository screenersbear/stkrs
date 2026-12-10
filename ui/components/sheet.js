// A sheet: one scrap or Options. On the Mac it slides in over the wall from the right; on a phone it is the
// whole screen. Escape, the back button or a press beside it closes it. One at a time. inside: an element to dock it in
// instead (a project's notebook on the Mac, handoff 9B): no shade behind it, and the rest of the page stays usable.
let current = null;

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
  let closed = false;
  const onKey = (event) => { if (event.key === 'Escape') close(); };
  function close(now = false) {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey);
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
