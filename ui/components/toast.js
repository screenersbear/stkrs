// The confirmation every press gets: a short line at the bottom that fades after a few seconds. A message, not a
// button: paper, an ink edge, item 19's corners (radius 8). With an action (for
// example Undo) the line carries a button, or several (Open and Undo), and stays a little longer so there is time to press it, longest for Undo.
let timer = null;
let over = null; // watches for a note or panel opening while the line shows

// Never over a button (handoff 20): with an open note's action rings, or its pinned update bar, at the foot, the line
// sits just above them.
function lift(el) {
  el.style.bottom = '';
  const box = el.getBoundingClientRect();
  const under = [...document.querySelectorAll('.sheet .acts, .sheet .tint-panel, .sheet .log-add, .hold-menu, .ask-acts')].map((a) => a.getBoundingClientRect())
    .filter((r) => r.height > 0 && box.bottom > r.top && box.top < r.bottom);
  if (under.length) el.style.bottom = `${Math.max(0, innerHeight - Math.min(...under.map((r) => r.top)) + 10)}px`;
}

// While it shows, a note, a panel or a menu that opens under it moves it up (2026-12-24: it stayed over their buttons).
function follow(el) {
  over?.();
  let due = 0;
  const again = () => { cancelAnimationFrame(due); due = requestAnimationFrame(() => (el.classList.contains('show') ? lift(el) : over?.())); };
  const seen = new MutationObserver((changes) => { if (changes.some((c) => !el.contains(c.target))) again(); });
  seen.observe(document.body, { childList: true, subtree: true });
  document.addEventListener('transitionend', again);
  over = () => { seen.disconnect(); document.removeEventListener('transitionend', again); over = null; };
}

export function toast(text, bad = false, action = null) {
  const el = document.getElementById('toast');
  if (!el || !text) return;
  el.textContent = text;
  const acts = [action].flat().filter(Boolean);
  for (const one of acts) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'b-second toast-act';
    button.textContent = one.label;
    button.onclick = () => { el.classList.remove('show'); one.run(); };
    el.append(button);
  }
  el.classList.toggle('bad', !!bad);
  el.classList.toggle('acts', acts.length > 0);
  el.classList.add('show');
  lift(el);
  follow(el);
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('show'), acts.some((one) => one.label === 'Undo') ? 8000 : acts.length ? 4500 : bad ? 6000 : 3200);
}
