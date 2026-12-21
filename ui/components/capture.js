// The green bar (handoff 15, Starky, 2026-12-13: "I dont like giving the title last"). At rest it is only the title
// line ("What's loose?", or "Add to this project") and the ring +. A tap, a click or the first letter opens it into one
// green box: on the phone it fills the screen down to the keyboard; on the Mac it drops down over the wall (his words:
// "maybe the mac doesn't fill the entire screen but it comes down"). Above the box: the X, the Checklist and Page
// switches and Save. Inside: the title first, a thin ink rule, then the body. Return in the title goes to the body;
// in the body it writes more; Command-Return or Save keeps it. The paperclip sits at the foot of the box.
// Checklist (Starky, 2026-12-03/06/09): every body line is one thing to do, drawn with a ring as he types ("○ milk"),
// and the rings can't be deleted. Bullets typed without it make points. Page (2026-12-12) keeps it as a page from the
// first word. Note | Checklist | Page sit side by side, Note on at the start, and a white box slides to the one that is
// on, so a switch to Page is plain to see (Starky, 2026-12-21). The X closes: an empty box is not kept; one with words stays as a draft.
import { icon } from '../logic/icons.mjs';
import { dotSvg, INK } from '../logic/dots.mjs';
import { backInRing, boxFit, composed, draftFrom, draftText, keepRings, mayDrag, newRingLine, nothingIn, ringed, titleLine } from '../logic/jot.mjs';
import { pickedHtml } from '../logic/attachments.mjs';
import { toolsHtml } from '../logic/scrap-html.mjs';
import { applyTool } from '../logic/write-tools.mjs';

const BODY_HINT = 'Return to write more. Or just Save.'; // the empty body (Checklist on shows its ring instead)
const REST = 'What’s loose?';

export function wireCapture({ form, onKeep }) {
  const title = form.querySelector('#jot-title');
  const box = form.querySelector('.jot-box textarea');
  const list = form.querySelector('.jot-list');
  const page = form.querySelector('.jot-page');
  const note = form.querySelector('.jot-note');
  const kinds = form.querySelector('.jot-kinds');
  const cap = form.querySelector('.jot-cap');
  form.querySelector('.capture-go').innerHTML = icon('add');
  list.innerHTML = `${dotSvg({ color: INK, cut: 'half' }, 14)}<span>Checklist</span>`;
  page.innerHTML = `${dotSvg({ color: INK, cut: 'ring' }, 14)}<span>Page</span>`;
  note.innerHTML = `${dotSvg({ color: INK, cut: 'full' }, 14)}<span>Note</span>`;
  const isList = () => list.getAttribute('aria-pressed') === 'true';
  const isPage = () => page.getAttribute('aria-pressed') === 'true';
  // The white box moves under the switch that is on (it has no size while the box is shut: drawn again on open).
  const slide = () => {
    const on = kinds.querySelector('[aria-pressed="true"]');
    kinds.style.setProperty('--slide-x', `${on.offsetLeft}px`);
    kinds.style.setProperty('--slide-w', `${on.offsetWidth}px`);
  };
  const setKind = (kind) => {
    note.setAttribute('aria-pressed', String(kind === 'note'));
    list.setAttribute('aria-pressed', String(kind === 'list'));
    page.setAttribute('aria-pressed', String(kind === 'page'));
    box.placeholder = kind === 'list' ? '' : BODY_HINT;
    cap.textContent = { note: 'Title', list: 'Checklist title', page: 'Page title' }[kind];
    form.dataset.kind = kind; // Page shows the writing tools over the body (band.css)
    slide();
  };
  const drawPage = (on) => setKind(on ? 'page' : isList() ? 'list' : 'note');
  const setList = (on) => setKind(on ? 'list' : isPage() ? 'page' : 'note');
  // Photos and files picked for this note (the paperclip), waiting at the foot of the box until it is kept.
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
  let composer;
  const keep = async () => {
    if (!composer.isOpen()) { composer.open(); return; } // the plus at rest opens the box
    const head = title.value;
    const text = box.value;
    const files = picked;
    if (nothingIn({ title: head, body: text }) && !files.length) { title.focus(); return; } // nothing but rings: nothing to keep
    const asPage = isPage();
    const made = composed({ title: head, body: text, list: isList() });
    title.value = '';
    box.value = '';
    picked = [];
    showPicked();
    setKind('note');
    composer.close();
    await onKeep(made.text, { list: made.list, page: asPage, files, title: made.title });
  };
  // A second press on Checklist or Page goes back to a plain note, as before.
  const pick = (kind) => {
    const next = (kind === 'list' && isList()) || (kind === 'page' && isPage()) ? 'note' : kind;
    box.value = ringed(box.value, next === 'list'); // only a checklist has rings
    setKind(next);
    box.focus();
  };
  // With Page on, the page's writing tools (icons) sit over the body (Starky, 2026-12-21: "formatting options above the
  // typing area even in the quick type"). They type plain markdown into the body; the caret stays where it was.
  form.querySelector('.jot-head').insertAdjacentHTML('afterend', toolsHtml('capture-text'));
  const tools = form.querySelector('.write-tools');
  tools.addEventListener('pointerdown', (event) => event.preventDefault()); // keep the caret (and the phone's keyboard) in the body
  tools.addEventListener('mousedown', (event) => event.preventDefault());
  tools.addEventListener('click', (event) => {
    const hit = event.target.closest('[data-tool]');
    if (!hit) return;
    const got = applyTool(hit.dataset.tool, box.value, box.selectionStart, box.selectionEnd);
    box.value = got.value;
    box.focus();
    box.setSelectionRange(got.start, got.end);
  });
  setKind('note');
  note.addEventListener('click', () => pick('note'));
  list.addEventListener('click', () => pick('list'));
  page.addEventListener('click', () => pick('page'));
  // A press anywhere on the bar opens it (its edges count too: Starky, 2026-12-06). Open, a press on the green that is
  // not a button goes to the body: a tap below the title line.
  const press = (event) => {
    if (event.target.closest('button, .jot-picked')) return;
    if (!composer.isOpen()) composer.open();
    if (event.target.closest('textarea')) return;
    event.preventDefault();
    (composer.isOpen() && event.target.closest('.jot-box') ? box : title).focus();
  };
  if (window.PointerEvent) form.addEventListener('pointerdown', press);
  else ['touchstart', 'mousedown'].forEach((kind) => form.addEventListener(kind, press)); // iOS 12: touches, no pointers
  // With Checklist on, the rings stay (Starky, 2026-12-09): Backspace never takes one, and a cut or a paste that
  // left a line without one puts it back.
  const show = (next) => { box.value = next.value; box.setSelectionRange(next.caret, next.caret); };
  box.addEventListener('input', () => {
    if (isList() && box.value !== ringed(box.value, true)) show(keepRings(box.value, box.selectionStart));
  });
  box.addEventListener('keydown', (event) => {
    if (event.key === 'Backspace' && isList() && !event.isComposing) {
      const next = backInRing(box.value, box.selectionStart, box.selectionEnd);
      if (next) { event.preventDefault(); show(next); }
      return;
    }
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    if (event.metaKey || event.ctrlKey) { event.preventDefault(); keep(); return; }
    if (!isList()) return; // Return writes more
    event.preventDefault();
    show(newRingLine(box.value, box.selectionStart, box.selectionEnd));
  });
  form.addEventListener('submit', (event) => { event.preventDefault(); keep(); });
  composer = wireBox({ form, title, box, keep, isList, isPage, setKind, slide, hasFiles: () => picked.length > 0 });
  // Inside a project the bar says "Add to this project" in place of "What's loose?" (handoff 8A).
  const setHint = (words) => { title.placeholder = words || REST; };
  return { focus: () => title.focus(), setHint };
}

// Opening and closing the box, and the draft the X keeps for next time.
const DRAFT = 'stkrs-draft';
const stored = (text) => { try { if (text) localStorage.setItem(DRAFT, text); else localStorage.removeItem(DRAFT); } catch { /* private browsing: no draft */ } };
const storedDraft = () => { try { return localStorage.getItem(DRAFT); } catch { return null; } };

function wireBox({ form, title, box, keep, isList, isPage, setKind, slide, hasFiles }) {
  const root = document.documentElement;
  const band = form.parentElement;
  const view = window.visualViewport;
  const isOpen = () => form.classList.contains('open');
  // Phone: the box ends at the keyboard, the visible part of the screen. Mac: it drops from where the bar was, and
  // the band keeps the bar's height so nothing under it moves.
  const fit = () => {
    const at = boxFit({ inner: innerHeight, height: view ? view.height : innerHeight, top: view ? view.offsetTop : 0 });
    root.style.setProperty('--vvh', `${at.height}px`);
    root.style.setProperty('--vvt', `${at.top}px`);
    root.toggleAttribute('data-keys', at.keys);
    if (!at.keys && scrollY) scrollTo(0, 0); // the keyboard went down: put back any scroll it left behind
  };
  const later = () => setTimeout(fit, 300); // iOS reports the keyboard leaving a moment late
  // A drag scrolls only the body's own words or the picked files; nothing under the box moves.
  const hold = (event) => {
    if (!root.classList.contains('phone')) return;
    const t = event.target;
    const inBody = t === box;
    if (!mayDrag({ inBody, bodyScrolls: inBody && box.scrollHeight > box.clientHeight, inPicked: !!t.closest?.('.jot-picked') })) event.preventDefault();
  };
  const tall = () => { title.style.height = 'auto'; title.style.height = `${title.scrollHeight}px`; };
  // A click on the wall closes it, like the X, and does only that: the card under it does not open too.
  const swallow = (event) => { event.preventDefault(); event.stopPropagation(); };
  const outside = (event) => {
    if (form.contains(event.target)) return;
    shut();
    document.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => document.removeEventListener('click', swallow, true), 600); // a press that never became a click
  };
  const open = () => {
    if (isOpen()) return;
    fit();
    band.style.minHeight = `${band.offsetHeight}px`;
    root.style.setProperty('--jot-top', `${form.offsetTop}px`);
    form.classList.add('open');
    root.dataset.composing = '';
    view?.addEventListener('resize', fit);
    view?.addEventListener('scroll', fit);
    addEventListener('scroll', fit);
    form.addEventListener('focusout', later);
    document.addEventListener('touchmove', hold, { passive: false });
    document.addEventListener('pointerdown', outside, true);
    if (document.activeElement !== box) title.focus();
    tall();
    slide();
  };
  const close = () => {
    form.classList.remove('open');
    delete root.dataset.composing;
    band.style.minHeight = '';
    view?.removeEventListener('resize', fit);
    view?.removeEventListener('scroll', fit);
    removeEventListener('scroll', fit);
    form.removeEventListener('focusout', later);
    document.removeEventListener('touchmove', hold);
    root.removeAttribute('data-keys');
    document.removeEventListener('pointerdown', outside, true);
    stored(draftText({ title: title.value, body: box.value, list: isList(), page: isPage() }));
    title.blur();
    box.blur();
    title.style.height = '';
  };
  function shut() { // the X, Escape, or a click outside
    if (nothingIn({ title: title.value, body: box.value }) && !hasFiles()) { title.value = ''; box.value = ''; setKind('note'); }
    close();
  }
  form.querySelector('.jot-x').innerHTML = icon('close');
  form.querySelector('.jot-x').addEventListener('click', shut);
  form.addEventListener('keydown', (event) => { if (event.key === 'Escape' && isOpen()) { event.preventDefault(); shut(); } });
  title.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    if (event.metaKey || event.ctrlKey) { keep(); return; }
    box.focus(); // Return: on to the body
    box.setSelectionRange(box.value.length, box.value.length);
  });
  // The first letter typed at rest opens the box. The title is one line: words that arrive with a line break send the
  // rest to the top of the body.
  title.addEventListener('input', () => {
    if (!isOpen()) open();
    if (title.value.includes('\n')) {
      const { title: line, rest } = titleLine(title.value);
      title.value = line;
      if (rest) box.value = box.value ? `${rest}\n${box.value}` : rest;
      if (rest) box.focus();
    }
    tall();
  });
  box.addEventListener('focus', open);
  const draft = draftFrom(storedDraft());
  if (draft) {
    title.value = draft.title;
    box.value = draft.body;
    setKind(draft.list ? 'list' : draft.page ? 'page' : 'note');
  }
  return { isOpen, open, close };
}
