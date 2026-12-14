// The confirmation every press gets: a short line at the bottom that fades after a few seconds. With an action (for
// example Undo) the line carries one button and stays a little longer so there is time to press it.
let timer = null;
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
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('show'), action ? 8000 : bad ? 6000 : 3200);
}
