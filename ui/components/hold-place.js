// A NOTE DRAWN AGAIN STAYS WHERE HE WAS (2026-12-24: Pin, More or Update on a long page jumped to its top and lost the
// cursor). holdPlace(root) remembers what is scrolled, and the box he is typing in with his place in it; the function it
// gives puts them back once the note is drawn. A box that is gone, or something else focused since, is left alone.
const SCROLLS = '.sheet-body, .page-main, .page-log, .thread-body, .phase-body, .log-list';
// A button by what it does (its data-act and the like), so the keyboard stays on More after More is pressed.
const buttonNamed = (el) => (el.tagName === 'BUTTON' ? Object.entries(el.dataset).map(([key, value]) => `[data-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${CSS.escape(value)}"]`).join('') : '');
const nameOf = (el) => (el.id ? `#${el.id}` : el.dataset.line !== undefined ? `.item-words[data-line="${el.dataset.line}"]` : el.matches('[data-add]') ? '.item-words[data-add]' : buttonNamed(el));

export function holdPlace(root) {
  const scrolled = [...root.querySelectorAll(SCROLLS)].filter((el) => el.scrollTop > 0).map((el) => [el.className, el.scrollTop]);
  const field = root.contains(document.activeElement) ? document.activeElement : null;
  const box = field ? nameOf(field) : '';
  const caret = box && field.caret?.(); // a page's own box (page-words.js)
  const picked = box && field.matches('textarea') ? [field.selectionStart, field.selectionEnd] : null;
  return () => {
    const again = box && root.querySelector(box);
    if (again && document.activeElement === document.body) {
      again.focus({ preventScroll: true });
      if (caret) again.place(caret.index, caret.at);
      if (picked) again.setSelectionRange(...picked);
    }
    for (const [name, top] of scrolled) { const el = [...root.querySelectorAll(SCROLLS)].find((one) => one.className === name); if (el) el.scrollTop = top; }
  };
}
