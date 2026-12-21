// The confirmation every press gets: a short line at the bottom that fades after a few seconds. A message, not a
// button: paper, an ink edge, item 19's corners (radius 8). With an action (for
// example Undo) the line carries a button, or several (Open and Undo), and stays a little longer so there is time to press it.
let timer = null;

// Never over a button (handoff 20): with an open note's action rings, or its pinned update bar, at the foot, the line
// sits just above them.
function lift(el) {
  el.style.bottom = '';
  const box = el.getBoundingClientRect();
  const under = [...document.querySelectorAll('.sheet .acts, .sheet .tint-panel, .sheet .log-add')].map((a) => a.getBoundingClientRect())
    .filter((r) => r.height > 0 && box.bottom > r.top && box.top < r.bottom);
  if (under.length) el.style.bottom = `${Math.max(0, innerHeight - Math.min(...under.map((r) => r.top)) + 10)}px`;
}

export function toast(text, bad = false, action = null) {
  const el = document.getElementById('toast');
  if (!el || !text) return;
  el.textContent = text;
  for (const one of [action].flat().filter(Boolean)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'b-second toast-act';
    button.textContent = one.label;
    button.onclick = () => { el.classList.remove('show'); one.run(); };
    el.append(button);
  }
  el.classList.toggle('bad', !!bad);
  el.classList.toggle('acts', !!action);
  el.classList.add('show');
  lift(el);
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('show'), action ? 8000 : bad ? 6000 : 3200);
}
