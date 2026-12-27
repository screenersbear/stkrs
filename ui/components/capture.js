// The green bar (handoff 15; the whole story is in docs/DESIGN.md, Wall): at rest the title line and the ring +; a tap
// opens one green box with the X, Note | Checklist | Page (| Update in a project, 27) and Save, then title and body.
// The X closes (words stay as a draft); Command-Return or Save keeps it.
import { icon } from '../logic/icons.mjs';
import { dotSvg, INK } from '../logic/dots.mjs';
import { backInRing, boxFit, bulletsFor, bulletsKept, composed, draftFrom, draftText, keepRings, mayDrag, newRingLine, nothingIn, ringed, titleLine, updateWords } from '../logic/jot.mjs';
import { pickedHtml } from '../logic/attachments.mjs';

const BODY_HINT = 'Return to write more. Or just Save.'; // the empty body (Checklist on shows its ring instead)
const REST = 'What’s loose?';

export function wireCapture({ form, onKeep, pageTools }) {
  const title = form.querySelector('#jot-title');
  const box = form.querySelector('.jot-box textarea');
  const list = form.querySelector('.jot-list');
  const page = form.querySelector('.jot-page');
  const note = form.querySelector('.jot-note');
  const update = form.querySelector('.jot-update');
  let where = ''; // where an update lands; '' outside a project
  const kinds = form.querySelector('.jot-kinds');
  const cap = form.querySelector('.jot-cap');
  form.querySelector('.capture-go').innerHTML = icon('add');
  list.innerHTML = `${dotSvg({ color: INK, cut: 'half' }, 14)}<span>Checklist</span>`;
  page.innerHTML = `${dotSvg({ color: INK, cut: 'ring' }, 14)}<span>Page</span>`;
  note.innerHTML = `${dotSvg({ color: INK, cut: 'full' }, 14)}<span>Note</span>`;
  let tools;
  const isList = () => list.getAttribute('aria-pressed') === 'true';
  const isPage = () => page.getAttribute('aria-pressed') === 'true';
  const isUpdate = () => update.getAttribute('aria-pressed') === 'true';
  const slide = () => {
    if (!form.classList.contains('open')) return; // open() draws it
    const on = kinds.querySelector('[aria-pressed="true"]');
    kinds.style.setProperty('--slide-x', `${on.offsetLeft}px`);
    kinds.style.setProperty('--slide-w', `${on.offsetWidth}px`);
  };
  const setKind = (kind) => {
    note.setAttribute('aria-pressed', String(kind === 'note'));
    list.setAttribute('aria-pressed', String(kind === 'list'));
    page.setAttribute('aria-pressed', String(kind === 'page'));
    update.setAttribute('aria-pressed', String(kind === 'update'));
    box.placeholder = { list: '', update: 'No title. It is dated when you save.' }[kind] ?? BODY_HINT;
    cap.textContent = { note: 'Title', list: 'Checklist title', page: 'Page title', update: where }[kind];
    form.dataset.kind = kind;
    if (kind === 'page' && !tools) tools = pageTools?.(form, box); // loaded on the first Page (ui/components/jot-tools.js)
    slide();
  };
  // Photos and files picked with the paperclip wait at the foot of the box.
  const fileBox = document.getElementById('jot-file');
  const pickedBox = document.getElementById('jot-picked');
  let picked = [];
  const showPicked = () => { pickedBox.innerHTML = pickedHtml(picked); };
  const heldFiles = () => import('../data/picked-draft.js'); // they wait with the draft; loaded once there are some
  const setPicked = (files) => { picked = files; showPicked(); heldFiles().then((m) => m.keepPicked(picked)); };
  if (flagged()) heldFiles().then((m) => m.waitingPicked()).then((files) => { if (files.length) { picked = [...files, ...picked]; showPicked(); } });
  form.querySelector('.jot-attach').innerHTML = icon('attach');
  form.querySelector('.jot-attach').addEventListener('click', () => fileBox.click());
  fileBox.addEventListener('change', () => { setPicked([...picked, ...fileBox.files]); fileBox.value = ''; box.focus(); });
  pickedBox.addEventListener('click', (event) => {
    const off = event.target.closest('[data-unpick]');
    if (!off) return;
    setPicked(picked.filter((_, i) => i !== Number(off.dataset.unpick)));
  });
  // Bullet, a ring beside the paperclip on a plain note (Starky, 2026-12-27); its keys load with the first focus.
  const dots = form.querySelector('.jot-bullet');
  let wired;
  const bullets = () => (wired ??= import('./jot-bullets.js').then((m) => m.wireBullets(box, () => form.dataset.kind === 'note')));
  dots.innerHTML = icon('bullet');
  dots.addEventListener('pointerdown', (event) => event.preventDefault()); // the caret and the keyboard stay
  dots.addEventListener('mousedown', (event) => event.preventDefault());
  dots.addEventListener('click', () => bullets().then((press) => press()));
  box.addEventListener('focus', bullets);
  let composer;
  const keep = async () => {
    if (!composer.isOpen()) { composer.open(); return; } // the plus at rest opens the box
    const head = title.value;
    const text = isList() ? box.value : bulletsKept(box.value);
    const files = picked;
    if (nothingIn({ title: head, body: text }) && !files.length) { title.focus(); return; } // nothing but rings: nothing to keep
    const kind = form.dataset.kind;
    const draft = draftText({ title: head, body: text, list: isList(), page: isPage() });
    const made = composed({ title: head, body: text, list: isList() });
    title.value = '';
    box.value = '';
    picked = [];
    showPicked();
    setKind('note');
    composer.close();
    if (!document.documentElement.classList.contains('phone')) title.focus(); // on to the next thought, no click needed (2026-12-24)
    stored(draft); // the words stay as a draft until they are kept
    const kept = await (kind === 'update' ? onKeep(updateWords(head, text), { update: true, files })
      : onKeep(made.text, { list: made.list, page: kind === 'page', files, title: made.title }));
    if (kept === false) giveBack({ head, text, files, kind });
    else {
      if (storedDraft() === draft) stored('');
      if (files.length) heldFiles().then((m) => m.keepPicked(picked));
    }
  };
  // Not kept (the engine was away, the phone is full): the words and files come back to the box, under anything typed since.
  const giveBack = ({ head, text, files, kind }) => {
    if (nothingIn({ title: title.value, body: box.value })) { title.value = head; box.value = text; setKind(kind); }
    else box.value = [box.value, head, text].filter(Boolean).join('\n');
    picked = [...files, ...picked];
    showPicked();
    stored(draftText({ title: title.value, body: box.value, list: isList(), page: isPage() }));
    if (document.activeElement === document.body || document.activeElement === title) composer.open();
  };
  // A second press on Checklist or Page: back to a note.
  const pick = (kind) => {
    const next = (kind === 'list' && isList()) || (kind === 'page' && isPage()) || (kind === 'update' && isUpdate()) ? 'note' : kind;
    box.value = ringed(bulletsFor(box.value, next), next === 'list'); // only a checklist has rings
    setKind(next);
    box.focus();
  };
  // The phone's Stages bar opens it with Update on (ui/pages/project-log.js).
  document.addEventListener('jot-update', () => { if (!where) return; composer.open(); box.value = ringed(bulletsFor(box.value, 'update'), false); setKind('update'); box.focus(); });
  setKind('note');
  note.addEventListener('click', () => pick('note'));
  list.addEventListener('click', () => pick('list'));
  page.addEventListener('click', () => pick('page'));
  update.addEventListener('click', () => pick('update'));
  // A press anywhere on the bar opens it (Starky, 2026-12-06); open, a press on the green below the title goes to the body.
  const press = (event) => {
    if (event.target.closest('button, .jot-picked')) return;
    if (!composer.isOpen()) composer.open();
    if (event.target.closest('textarea')) return;
    event.preventDefault();
    (composer.isOpen() && event.target.closest('.jot-box') ? box : title).focus();
  };
  if (window.PointerEvent) form.addEventListener('pointerdown', press);
  else ['touchstart', 'mousedown'].forEach((kind) => form.addEventListener(kind, press)); // iOS 12: touches, no pointers
  // With Checklist on, the rings stay (Starky, 2026-12-09): Backspace or a cut or paste never takes one.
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
  // Every letter is in the draft, so a reload or a phone that lets STKRS go loses nothing (2026-12-24).
  form.addEventListener('input', () => stored(draftText({ title: title.value, body: box.value, list: isList(), page: isPage() })));
  composer = wireBox({ form, title, box, keep, isList, isPage, setKind, slide, hasFiles: () => picked.length > 0 });
  // Inside a project the bar says "Add to this project" in place of "What's loose?" (handoff 8A); caption: see where.
  const setHint = (words, caption = '') => {
    title.placeholder = words || REST;
    where = caption;
    if (isUpdate()) setKind(where ? 'update' : 'note');
  };
  return { focus: () => title.focus(), open: () => { composer.open(); title.focus(); }, setHint };
}

// Opening and closing the box, and the X's draft.
const DRAFT = 'stkrs-draft';
const stored = (text) => { try { if (text) localStorage.setItem(DRAFT, text); else localStorage.removeItem(DRAFT); } catch { /* private browsing: no draft */ } };
const flagged = () => { try { return localStorage.getItem('stkrs-draft-files'); } catch { return null; } }; // ui/data/picked-draft.js
const storedDraft = () => { try { return localStorage.getItem(DRAFT); } catch { return null; } };

function wireBox({ form, title, box, keep, isList, isPage, setKind, slide, hasFiles }) {
  const root = document.documentElement;
  const band = form.parentElement;
  const view = window.visualViewport;
  const isOpen = () => form.classList.contains('open');
  // Phone: the box ends at the keyboard. Mac: it drops from the bar, whose height the band keeps.
  const fit = () => {
    const at = boxFit({ inner: innerHeight, height: view ? view.height : innerHeight, top: view ? view.offsetTop : 0 });
    root.style.setProperty('--vvh', `${at.height}px`);
    root.style.setProperty('--vvt', `${at.top}px`);
    root.toggleAttribute('data-keys', at.keys);
    if (!at.keys && scrollY) scrollTo(0, 0); // the keyboard went down
  };
  const later = () => setTimeout(fit, 300); // iOS reports the keyboard leaving a moment late
  // A drag scrolls only the body or the picked files.
  const hold = (event) => {
    if (!root.classList.contains('phone')) return;
    const t = event.target;
    const inBody = t === box;
    if (!mayDrag({ inBody, bodyScrolls: inBody && box.scrollHeight > box.clientHeight, inPicked: !!t.closest?.('.jot-picked') })) event.preventDefault();
  };
  const tall = () => { title.style.height = 'auto'; title.style.height = `${title.scrollHeight}px`; };
  // A click on the wall closes it, like the X, and opens no card under it.
  const swallow = (event) => { event.preventDefault(); event.stopPropagation(); };
  const outside = (event) => {
    if (form.contains(event.target)) return;
    shut();
    document.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => document.removeEventListener('click', swallow, true), 600); // a press that never became a click
  };
  // Words waiting in the bar at rest say so (2026-12-24: a draft looked like the empty bar's hint).
  const waiting = () => form.toggleAttribute('data-draft', !nothingIn({ title: title.value, body: box.value }) || hasFiles());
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
    waiting();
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
  // The first letter typed at rest opens the box. The title is one line: a pasted line break sends the rest to the body.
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
  title.addEventListener('blur', () => waiting());
  const draft = draftFrom(storedDraft());
  if (draft) {
    title.value = draft.title;
    box.value = draft.body;
    setKind(draft.list ? 'list' : draft.page ? 'page' : 'note');
  }
  waiting();
  return { isOpen, open, close };
}
