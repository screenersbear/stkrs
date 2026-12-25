// THE SMALL PLUS BESIDE HIGHLIGHTED WORDS (handoff 24). In an open note or page, highlighting words shows a small plus
// just past them; pressing it asks "Take this to a new" Note or Page (ui/logic/take.mjs). The new one is kept, the
// highlight let go, and a line says "Made a note" with Open and Undo. The plus never takes the press that starts a
// highlight, so the phone's own Copy and Paste still come up; on the phone it sits under the words, clear of them.
// Loaded once a note opens (ui/pages/scrap.js). getScrap: the note as it is now.
import { ask } from './ask.js';
import { toast } from './toast.js';
import { icon } from '../logic/icons.mjs';
import { takeAsk, takeSaid, takeTo, takenWords } from '../logic/take.mjs';

const FIELDS = '#words, .item-words, .log-text, page-words';

// The highlighted words inside one of the note's own writing boxes, with where they end on screen; or null.
function picked(root, at) {
  const field = document.activeElement;
  if (field?.matches?.('textarea') && root.contains(field) && field.matches(FIELDS)) {
    const text = field.value.slice(field.selectionStart, field.selectionEnd);
    const box = field.getBoundingClientRect();
    return { text, x: at?.x ?? box.right - 40, y: at?.y ?? box.top + 20 };
  }
  const sel = getSelection();
  if (!sel?.rangeCount || sel.isCollapsed) return null;
  const range = sel.getRangeAt(0);
  const home = range.commonAncestorContainer;
  const inside = (home.nodeType === 1 ? home : home.parentElement)?.closest?.(FIELDS);
  if (!inside || !root.contains(inside)) return null;
  const end = [...range.getClientRects()].pop() ?? range.getBoundingClientRect();
  return { text: sel.toString(), x: end.right, y: end.bottom - 12 };
}

// Let go of the highlight, so the words read plainly again.
function letGo() {
  const field = document.activeElement;
  if (field?.matches?.('textarea')) field.setSelectionRange(field.selectionEnd, field.selectionEnd);
  else getSelection()?.collapseToEnd?.();
}

export function wireTake(sheet, ctx, getScrap) {
  const root = sheet.el;
  const plus = document.createElement('button');
  plus.type = 'button';
  plus.className = 'ring-btn take-plus'; // a ring like every other small button (2026-12-24: it was a squashed box)
  plus.style.cssText = 'position: fixed; z-index: 35; width: 36px; height: 36px; padding: 0; display: none; place-items: center; background: var(--paper);';
  plus.setAttribute('aria-label', 'Take this to a new note or page');
  plus.innerHTML = icon('plus', 18);
  document.body.append(plus);
  let words = '';
  let at = null; // where the finger or pointer let go

  const hide = () => { plus.style.display = 'none'; words = ''; };
  const show = () => {
    const got = picked(root, at);
    words = takenWords(got?.text);
    if (!words || !root.isConnected) return hide();
    const phone = document.documentElement.classList.contains('phone');
    plus.style.left = `${Math.max(8, Math.min(innerWidth - 44, got.x + (phone ? -18 : 8)))}px`;
    plus.style.top = `${Math.max(8, Math.min(innerHeight - 44, got.y + (phone ? 28 : -18)))}px`;
    plus.style.display = 'grid';
    return undefined;
  };
  // A moment after the highlight settles, so it never jumps about while he drags.
  let wait = null;
  const soon = () => {
    clearTimeout(wait);
    if (!root.isConnected) return away(); // the note has closed: the plus goes with it
    wait = setTimeout(show, 250);
    return undefined;
  };
  function away() {
    plus.remove();
    document.removeEventListener('selectionchange', soon);
  }
  const onUp = (event) => { at = event.clientX || event.clientY ? { x: event.clientX, y: event.clientY } : at; soon(); };
  document.addEventListener('selectionchange', soon);
  root.addEventListener('select', soon, true);
  root.addEventListener('pointerup', onUp);
  root.addEventListener('keyup', () => { at = null; soon(); });
  root.addEventListener('scroll', hide, true);
  soon(); // words already highlighted before this loaded (the note opened a moment ago) get their plus too

  // The press that keeps the highlight: no focus taken, no keyboard closed.
  plus.addEventListener('pointerdown', (event) => event.preventDefault());
  plus.addEventListener('mousedown', (event) => event.preventDefault());
  plus.addEventListener('click', async () => {
    const text = words;
    hide();
    const answer = await ask(takeAsk());
    if (!answer.ok) return soon(); // Cancel: the words are still highlighted, so the plus comes back (WebKit fires no selectionchange)
    const made = takeTo(getScrap(), text, answer.pick, { date: ctx.now(), from: document.documentElement.dataset.from });
    if (!made) return;
    try {
      await ctx.save(made);
      letGo();
      const undo = async () => { await ctx.unmake(made); toast('Taken back.'); };
      toast(takeSaid(answer.pick), false, [{ label: 'Open', run: () => ctx.open(made.id) }, { label: 'Undo', run: undo }]);
    } catch (error) {
      toast(error.message, true);
    }
  });
}
