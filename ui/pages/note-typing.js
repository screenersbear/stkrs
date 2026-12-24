// TYPING IN AN OPEN NOTE. What he types is kept a moment after he stops, and at once when STKRS is put away or closed
// (2026-12-24: the last half second, and a title still being typed, were lost). A checklist's items are typed straight
// into: Return adds one under it, Backspace in an empty one takes it away.
// note: { sheet, view, ctx, scrap (the note now; set here too), fit(), sizeItem(field), keep(next, said), iso(), tinted() } from ui/pages/scrap.js
import { checklistHtml, headHtml, topHtml } from '../logic/scrap-html.mjs';
import { edited } from '../logic/ids.mjs';
import { addItemAfter, addItemBefore, appendItem, dropItem, pasteItems, setItemText, splitItem } from '../logic/item-edits.mjs';
import { withWords } from '../logic/page-log.mjs';
import { toast } from '../components/toast.js';

const LINES = '.item-words, .file-caption, .title-words, .log-text, .log-words'; // boxes that grow with their words

export function wireTyping(note) {
  const { sheet: { el }, view, ctx } = note;
  let typing = null;

  // Its new words, or title, put it on another shelf: the shelf's name at the top follows, and says so (2026-12-24).
  const shelved = (was) => {
    if (note.scrap.shelf === was.shelf) return;
    const now = document.createElement('div');
    now.innerHTML = headHtml(note.scrap, { open: view.open === 'move' });
    el.querySelector('.shelf-btn')?.replaceWith(now.querySelector('.shelf-btn'));
    note.tinted();
    toast(`Now on ${note.scrap.shelf}.`);
  };

  async function flush() {
    if (!typing) return;
    clearTimeout(typing.timer);
    const { text, from } = typing;
    typing = null;
    if (!ctx.get(note.scrap.id)) return; // thrown away
    const next = edited(note.scrap, text, ctx.now());
    if (next === note.scrap) return;
    const kindChanged = next.kind !== note.scrap.kind;
    const was = note.scrap;
    note.scrap = next;
    shelved(was);
    if (kindChanged) {
      el.querySelector('.scrap-top').outerHTML = topHtml(next, { open: view.open === 'kind' });
      note.sheet.setWide(next.kind === 'page');
    }
    const list = el.querySelector('.items');
    if (list && from !== 'item') list.outerHTML = checklistHtml(next, view) || '<span></span>';
    try { await ctx.save(next); } catch (error) { toast(error.message, true); }
  }

  el.addEventListener('input', (event) => {
    if (event.target.matches?.(LINES)) note.sizeItem(event.target);
    const item = event.target.closest('.item-words[data-line]');
    if (event.target.id !== 'words' && !item) return;
    const before = typing?.text ?? note.scrap.text;
    if (!typing) typing = { text: '', timer: null, from: '' };
    typing.from = item ? 'item' : 'box';
    // A page's box holds only the writing above its log (ui/logic/page-log.mjs), so the log is kept as it is.
    const box = note.scrap.kind === 'page' ? withWords(before, event.target.value) : event.target.value;
    typing.text = item ? setItemText(before, Number(item.dataset.line), item.value) : box;
    if (!item) note.fit();
    clearTimeout(typing.timer);
    typing.timer = setTimeout(flush, 500);
  });

  // The cursor into one item after the sheet is drawn again (-1: the Add an item row).
  const focusItem = (index) => {
    const field = el.querySelector(index >= 0 ? `.item-words[data-line="${index}"]` : '.item-words[data-add]');
    if (field) { field.focus(); field.setSelectionRange(field.value.length, field.value.length); }
  };
  // The Add an item row's words, as a new item. stay: the cursor goes back in the row for the next one.
  const addFrom = async (field, stay = false) => {
    const words = field.value.trim();
    if (!words) return;
    field.value = '';
    await flush();
    note.keep({ ...note.scrap, text: appendItem(note.scrap.text, words).text, changed: note.iso() });
    if (stay) focusItem(-1);
  };
  // caret: where in the item it goes (its end, unless said).
  const changeItem = async (change, index, caret) => {
    await flush();
    const next = change(note.scrap.text, index);
    note.keep({ ...note.scrap, text: next.text, changed: note.iso() });
    focusItem(next.index);
    if (caret !== undefined) document.activeElement.setSelectionRange?.(caret, caret);
  };
  // A list pasted into an item becomes items, one for each line (2026-12-24).
  el.addEventListener('paste', (event) => {
    const field = event.target.closest?.('.item-words');
    if (!field) return;
    const row = field.dataset.line === undefined ? -1 : Number(field.dataset.line);
    const [before, after] = [field.value.slice(0, field.selectionStart), field.value.slice(field.selectionEnd)];
    const pasted = event.clipboardData?.getData('text/plain');
    if (!pasteItems(note.scrap.text, row, before, pasted, after)) return;
    event.preventDefault();
    if (row < 0) field.value = '';
    changeItem((text, at) => pasteItems(text, at, before, pasted, after), row);
  });
  el.addEventListener('keydown', (event) => {
    // A caption or a title is one line: Return keeps it (by leaving the box).
    if (event.target.matches?.('.file-caption, .title-words') && event.key === 'Enter' && !event.isComposing) { event.preventDefault(); return event.target.blur(); }
    const field = event.target.closest('.item-words');
    // Shift-Return goes to the next line in the same item, as everywhere (Starky, 2026-12-07); Return makes a new item.
    if (!field || event.isComposing || (event.key === 'Enter' && event.shiftKey)) return undefined;
    const row = field.dataset.line === undefined ? -1 : Number(field.dataset.line);
    if (event.key === 'Enter') {
      event.preventDefault();
      if (row < 0) return addFrom(field, true);
      // The caret before the first letter: the item moves down one and he types on the new one where it was.
      const [from, to] = [field.selectionStart, field.selectionEnd];
      if (field.value && to === 0) return changeItem(addItemBefore, row);
      const [before, after] = [field.value.slice(0, from), field.value.slice(to)];
      if (!after.trim()) return changeItem(addItemAfter, row);
      return changeItem((text, at) => splitItem(text, at, before, after), row, 0); // in the middle: the rest goes down
    }
    if (event.key === 'Backspace' && field.value === '' && row >= 0) { event.preventDefault(); return changeItem(dropItem, row); }
    return undefined;
  });

  // Leaving the Add an item row keeps what is in it. When a press is what took him out, the note is drawn again only
  // once that press has landed (2026-12-24: the first press after a half-typed item did nothing, its button redrawn).
  let pressed = false;
  let left = null;
  const landed = () => { pressed = false; const field = left; left = null; if (field) addFrom(field); };
  const down = window.PointerEvent ? ['pointerdown', 'pointerup', 'pointercancel'] : ['touchstart', 'touchend', 'touchcancel'];
  const press = () => { pressed = true; };
  const release = () => setTimeout(landed, 60); // after the click, which comes right behind
  el.addEventListener(down[0], press, true);
  addEventListener(down[1], release, true);
  addEventListener(down[2], release, true);
  el.addEventListener('focusout', (event) => {
    if (!event.target.matches?.('.item-words[data-add]')) return;
    if (pressed && event.target.value.trim()) left = event.target; else addFrom(event.target);
  });

  // Put away (another app, the phone locked) or closed: everything half typed is kept now.
  const putAway = () => {
    if (document.visibilityState === 'visible') return;
    const field = document.activeElement;
    if (el.contains(field) && field.matches('.title-words, .file-caption, .log-text')) field.dispatchEvent(new Event('change', { bubbles: true }));
    const row = el.querySelector('.item-words[data-add]');
    if (row) addFrom(row); else flush();
    flush();
  };
  const leaving = () => { const field = document.activeElement; if (el.contains(field)) field.blur(); flush(); };
  document.addEventListener('visibilitychange', putAway);
  addEventListener('pagehide', leaving);

  // Closing: what waits is kept, and nothing listens on.
  const stop = () => {
    const row = left ?? el.querySelector('.item-words[data-add]');
    left = null;
    if (row) addFrom(row);
    flush();
    document.removeEventListener('visibilitychange', putAway);
    removeEventListener('pagehide', leaving);
    removeEventListener(down[1], release, true);
    removeEventListener(down[2], release, true);
  };
  return { flush, shelved, busy: () => !!typing, stop };
}
