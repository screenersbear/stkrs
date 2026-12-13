// The jot line: type, press Return (on the Mac) or the ring +, and it is kept and sorted. On the phone Return
// starts a new line, so a list is easy to type. The box grows with the words and is empty and ready again straight
// after. The Checklist switch beside it makes the scrap a checklist as he types (bullets typed without it make
// points): every line, the first too, is one thing to do, drawn with a ring as he types ("○ milk").
// While it is on, Return starts a new ringed line and Command-Return (or the +) keeps it. Empty, the bar shows a thick
// ink block that blinks like an old terminal (Starky, 2026-12-06), in place of a question.
// The Page switch (Starky, 2026-12-12: "sometimes it's just meant to start that way") keeps it as a page from the first
// word, with no note to grow it from: Return starts a new line, Command-Return or the + keeps it. Only one switch is on.
// Once on, the switch reads STKRS with a full dot (Starky, 2026-12-12), so the same button takes it back to a note.
// The phone (handoff 15, Starky, 2026-12-13): the bar is only words and the plus. A tap opens it into one green box
// down to the keyboard, title first; Checklist, Page and Save sit above it. See wireComposer below.
import { icon } from '../logic/icons.mjs';
import { dotSvg, INK } from '../logic/dots.mjs';
import { backInRing, composed, draftFrom, draftText, keepRings, newRingLine, nothingIn, ringed, titleLine } from '../logic/jot.mjs';
import { pickedHtml } from '../logic/attachments.mjs';

const HINTS = { off: '', on: 'One thing per line', page: 'Start a page' }; // off: the words an empty bar shows ('' for the blinking block)
const BODY_HINT = 'Return to write more. Or just Save.'; // the composer's empty body
const REST = 'What’s loose?';

export function wireCapture({ form, onKeep, returnKeeps = true, composer = false }) {
  if (composer) Object.assign(HINTS, { off: BODY_HINT, on: '', page: BODY_HINT });
  const box = form.querySelector('.jot-box textarea');
  const list = form.querySelector('.jot-list');
  form.querySelector('.capture-go').innerHTML = icon('add');
  const page = form.querySelector('.jot-page');
  list.innerHTML = `${dotSvg({ color: INK, cut: 'half' }, 14)}<span>Checklist</span>`;
  // Off it offers a page (thick ring); on it offers the way back to a plain note (STKRS, full dot).
  const drawPage = (on) => {
    page.setAttribute('aria-pressed', String(on));
    page.setAttribute('aria-label', on ? 'Back to a note' : 'Make it a page');
    page.innerHTML = on && !composer ? `${dotSvg({ color: INK, cut: 'full' }, 14)}<span>STKRS</span>` : `${dotSvg({ color: INK, cut: 'ring' }, 14)}<span>Page</span>`;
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
  const grow = () => { if (composer) { box.style.height = ''; blink(); return; } box.style.height = 'auto'; box.style.height = `${Math.min(box.scrollHeight + 4, innerHeight * 0.4)}px`; blink(); };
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
  let box2; // the composer (phone): set below
  const keep = async () => {
    if (box2 && !box2.isOpen()) { box2.open(); return; } // the plus at rest opens the box
    const text = box.value;
    const files = picked;
    const head = box2 ? box2.title.value : '';
    if (nothingIn({ title: head, body: text }) && !files.length) { (box2 ? box2.title : box).focus(); return; } // nothing but rings: nothing to keep
    const asList = isList();
    const asPage = isPage();
    const made = box2 ? composed({ title: head, body: text, list: asList }) : { text, title: '', list: asList };
    box.value = '';
    if (box2) box2.title.value = '';
    picked = [];
    showPicked();
    drawPage(false);
    setList(false);
    grow();
    if (box2) box2.close();
    await onKeep(made.text, { list: made.list, page: asPage, files, title: made.title, titled: !!box2 });
    if (!box2) box.focus();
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
    if (event.target.closest('textarea, button')) return;
    event.preventDefault();
    (box2 && !box2.isOpen() ? box2.title : box).focus(); // the phone's bar at rest starts with the title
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
  if (composer) {
    box2 = wireComposer({ form, box, keep, isList, isPage, setList, drawPage, hasFiles: () => picked.length > 0 });
  }
  // Inside a project the empty bar says "Add to this project" in place of the block (handoff 8A); on the phone, in
  // place of "What's loose?".
  const setHint = (words) => {
    if (box2) { box2.title.placeholder = words || REST; return; }
    HINTS.off = words;
    setList(isList());
  };
  return { focus: () => (box2 ? box2.title : box).focus(), setHint };
}

// The phone's composer (handoff 15). At rest only the title line ("What's loose?") and the plus show. A tap opens
// one green box down to the keyboard: the title first (Return moves to the body), Checklist / Page / Save above it,
// the paperclip at its foot. The X closes: an empty one is not kept, one with words stays as a draft for next time.
const DRAFT = 'stkrs-draft';
const stored = (text) => { try { if (text) localStorage.setItem(DRAFT, text); else localStorage.removeItem(DRAFT); } catch { /* private browsing: no draft */ } };
const storedDraft = () => { try { return localStorage.getItem(DRAFT); } catch { return null; } };

function wireComposer({ form, box, keep, isList, isPage, setList, drawPage, hasFiles }) {
  const title = form.querySelector('#jot-title');
  const root = document.documentElement;
  const view = window.visualViewport;
  const isOpen = () => form.classList.contains('open');
  // The box ends at the keyboard: the visible part of the screen, which shrinks while the keyboard is up.
  const fit = () => {
    root.style.setProperty('--vvh', `${Math.round(view ? view.height : innerHeight)}px`);
    root.style.setProperty('--vvt', `${Math.round(view ? view.offsetTop : 0)}px`);
  };
  const tall = () => { title.style.height = 'auto'; title.style.height = `${title.scrollHeight}px`; };
  const open = () => {
    if (isOpen()) return;
    fit();
    form.classList.add('open');
    root.dataset.composing = '';
    view?.addEventListener('resize', fit);
    view?.addEventListener('scroll', fit);
    if (document.activeElement !== box) title.focus();
    tall();
  };
  const close = () => {
    form.classList.remove('open');
    delete root.dataset.composing;
    view?.removeEventListener('resize', fit);
    view?.removeEventListener('scroll', fit);
    stored(draftText({ title: title.value, body: box.value, list: isList(), page: isPage() }));
    title.blur();
    box.blur();
    title.style.height = '';
  };
  const shut = () => { // the X, or Escape
    if (nothingIn({ title: title.value, body: box.value }) && !hasFiles()) { title.value = ''; box.value = ''; drawPage(false); setList(false); }
    close();
  };
  form.querySelector('.jot-x').innerHTML = icon('close');
  form.querySelector('.jot-x').addEventListener('click', shut);
  title.addEventListener('focus', open);
  box.addEventListener('focus', open);
  form.addEventListener('keydown', (event) => { if (event.key === 'Escape' && isOpen()) { event.preventDefault(); shut(); } });
  title.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    if (event.metaKey || event.ctrlKey) { keep(); return; }
    box.focus(); // Return: on to the body
    box.setSelectionRange(box.value.length, box.value.length);
  });
  // The title is one line: words that arrive with a line break send the rest to the top of the body.
  title.addEventListener('input', () => {
    if (title.value.includes('\n')) {
      const { title: line, rest } = titleLine(title.value);
      title.value = line;
      if (rest) box.value = box.value ? `${rest}\n${box.value}` : rest;
      setList(isList());
      if (rest) box.focus();
    }
    tall();
  });
  const draft = draftFrom(storedDraft());
  if (draft) {
    title.value = draft.title;
    box.value = draft.body;
    drawPage(draft.page);
    setList(draft.list);
  }
  return { title, isOpen, open, close };
}
