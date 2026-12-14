// The confirmation every press gets: a short line at the bottom that fades after a few seconds. A message, not a
// button: paper, an ink edge, item 19's corners (radius 8). With an action (for
// example Undo) the line carries one button and stays a little longer so there is time to press it.
let timer = null;

// Never over a button (handoff 20): with an open note's action rings at the foot, the line sits just above them.
function lift(el) {
  el.style.bottom = '';
  const acts = [...document.querySelectorAll('.sheet .acts')].map((a) => a.getBoundingClientRect()).find((r) => r.height > 0);
  const box = el.getBoundingClientRect();
  if (acts && box.bottom > acts.top && box.top < acts.bottom) el.style.bottom = `${Math.max(0, innerHeight - acts.top + 10)}px`;
}
export function toast(text, bad = false, action = null) {
  const el = document.getElementById('toast');
  if (!el || !text) return;
  el.textContent = text;
  if (action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'b-second toast-act';
    button.textContent = action.label;
    button.onclick = () => { el.classList.remove('show'); action.run(); };
    el.append(button);
  }
  el.classList.toggle('bad', !!bad);
  el.classList.toggle('acts', !!action);
  el.classList.add('show');
  lift(el);
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('show'), action ? 8000 : bad ? 6000 : 3200);
}
