// The jot line: type, press Return (on the Mac) or the ring +, and it is kept and sorted. On the phone Return
// starts a new line, so a list is easy to type. The box grows with the words and is empty and ready again straight
// after. The Checklist switch beside it makes the scrap a checklist as he types (bullets typed without it make
// points): every line, the first too, is one thing to do, drawn with a ring as he types ("○ milk").
// While it is on, Return starts a new ringed line and Command-Return (or the +) keeps it. Empty, the bar shows a thick
// ink block that blinks like an old terminal (Starky, 2026-12-06), in place of a question.
// The Page switch (Starky, 2026-12-12: "sometimes it's just meant to start that way") keeps it as a page from the first
// word, with no note to grow it from: Return starts a new line, Command-Return or the + keeps it. Only one switch is on.
// Once on, the switch reads STKRS with a full dot (Starky, 2026-12-12), so the same button takes it back to a note.
import { icon } from '../logic/icons.mjs';
import { dotSvg, INK } from '../logic/dots.mjs';
import { backInRing, keepRings, newRingLine, ringed } from '../logic/jot.mjs';
import { pickedHtml } from '../logic/attachments.mjs';

const HINTS = { off: '', on: 'One thing per line', page: 'Start a page' }; // off: the words an empty bar shows ('' for the blinking block)

export function wireCapture({ form, onKeep, returnKeeps = true }) {
  const box = form.querySelector('textarea');
  const list = form.querySelector('.jot-list');
  form.querySelector('.capture-go').innerHTML = icon('add');
  const page = form.querySelector('.jot-page');
  list.innerHTML = `${dotSvg({ color: INK, cut: 'half' }, 14)}<span>Checklist</span>`;
  // Off it offers a page (thick ring); on it offers the way back to a plain note (STKRS, full dot).
  const drawPage = (on) => {
    page.setAttribute('aria-pressed', String(on));
    page.setAttribute('aria-label', on ? 'Back to a note' : 'Make it a page');
    page.innerHTML = on ? `${dotSvg({ color: INK, cut: 'full' }, 14)}<span>STKRS</span>` : `${dotSvg({ color: INK, cut: 'ring' }, 14)}<span>Page</span>`;
  };
  const isList = () => list.getAttribute('aria-pressed') === 'true';
  const isPage = () => page.getAttribute('aria-pressed') === 'true';
  // The block shows while nothing is typed and the Checklist hint is not showing.
  const blink = () => { form.classList.toggle('empty', !box.value && !isList() && !isPage()); form.classList.toggle('hinted', !!HINTS.off); };
  const setList = (on) => {
    list.setAttribute('aria-pressed', String(on));
    if (on && isPage()) drawPage(false);
    box.placeholder = on ? HINTS.on : isPage() ? HINTS.page : HINTS.off;
    box.setAttribute('enterkeyhint', returnKeeps && !on && !isPage() ? 'done' : 'enter');
    blink();
  };
  const grow = () => { box.style.height = 'auto'; box.style.height = `${Math.min(box.scrollHeight + 4, innerHeight * 0.4)}px`; blink(); };
  // Photos and files picked for this note (the paperclip), shown under the bar until it is kept.
  const fileBox = document.getElementById('jot-file');
  const pickedBox = document.getElementById('jot-picked');
  let picked = [];
  const showPicked = () => { pickedBox.innerHTML = pickedHtml(picked); };
  form.querySelector('.jot-attach').innerHTML = icon('attach');
  form.querySelector('.jot-attach').addEventListener('click', () => fileBox.click());
  fileBox.addEventListener('change', () => { picked = [...picked, ...fileBox.files]; fileBox.value = ''; showPicked(); box.focus(); });
  pickedBox.addEventListener('click', (event) => {
    const off = event.target.closest('[data-unpick]');
    if (!off) return;
    picked = picked.filter((_, i) => i !== Number(off.dataset.unpick));
    showPicked();
  });
  const keep = async () => {
    const text = box.value;
    const files = picked;
    if (!text.replace(/○/g, '').trim() && !files.length) { box.focus(); return; } // nothing but rings: nothing to keep
    const asList = isList();
    const asPage = isPage();
    box.value = '';
    picked = [];
    showPicked();
    drawPage(false);
    setList(false);
    grow();
    await onKeep(text, { list: asList, page: asPage, files });
    box.focus();
  };
  drawPage(false);
  setList(false);
  grow(); // the bar starts at the height it keeps once typing begins, so the band never jumps
  list.addEventListener('click', () => {
    setList(!isList());
    box.value = ringed(box.value, isList());
    grow();
    box.focus();
  });
  page.addEventListener('click', () => {
    const on = !isPage();
    if (isList()) box.value = ringed(box.value, false); // a page has no rings
    drawPage(on);
    setList(false);
    grow();
    box.focus();
  });
  // A tap anywhere on the bar that is not one of its buttons starts typing, so its edges count too (Starky, 2026-12-06).
  form.addEventListener(window.PointerEvent ? 'pointerdown' : 'touchstart', (event) => { // iOS 12 has touches, no pointers
    if (event.target === box || event.target.closest('button')) return;
    event.preventDefault();
    box.focus();
  });
  // With Checklist on, the rings stay (Starky, 2026-12-09): Backspace never takes one, and a cut or a paste that
  // left a line without one puts it back.
  const show = (next) => { box.value = next.value; box.setSelectionRange(next.caret, next.caret); grow(); };
  box.addEventListener('input', () => {
    if (isList() && box.value !== ringed(box.value, true)) show(keepRings(box.value, box.selectionStart));
    grow();
  });
  box.addEventListener('keydown', (event) => {
    if (event.key === 'Backspace' && isList() && !event.isComposing) {
      const next = backInRing(box.value, box.selectionStart, box.selectionEnd);
      if (next) { event.preventDefault(); show(next); }
      return;
    }
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    if (event.metaKey || event.ctrlKey || (returnKeeps && !isList() && !isPage())) { event.preventDefault(); keep(); return; }
    if (!isList()) return;
    event.preventDefault();
    const next = newRingLine(box.value, box.selectionStart, box.selectionEnd);
    box.value = next.value;
    box.setSelectionRange(next.caret, next.caret);
    grow();
  });
  form.addEventListener('submit', (event) => { event.preventDefault(); keep(); });
  // Inside a project the empty bar says "Add to this project" in place of the block (handoff 8A).
  const setHint = (words) => { HINTS.off = words; setList(isList()); };
  return { focus: () => box.focus(), setHint };
}
