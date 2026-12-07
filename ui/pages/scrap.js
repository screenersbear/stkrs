// One scrap, open. Typing saves by itself (a moment after he stops); every press answers with a toast.
// A checklist's items are typed straight into (Return adds one under it, Backspace in an empty one takes it away).
// ctx: { get(id), all() -> every scrap, save(scrap) -> Promise, remove(id) -> Promise, now() -> Date, open(id): open
// another scrap in its place, onClose(), typeNow: put the cursor in the words straight away }
import { openSheet } from '../components/sheet.js';
import { toast } from '../components/toast.js';
import { checklistHtml, scrapHtml, topHtml } from '../logic/scrap-html.mjs';
import { KIND_WORDS, CUTS } from '../logic/dots.mjs';
import { edited } from '../logic/ids.mjs';
import { toggleItem, shownTitle, asChecklist, wordsForKind } from '../logic/words.mjs';
import { addItemAfter, appendItem, dropItem, setItemText } from '../logic/item-edits.mjs';
import { moveTo } from '../logic/sort.mjs';
import { addBecame, archive, bringBack, dropBecame, labelOf, moveOn, unarchive } from '../logic/became.mjs';
import { applyTool } from '../logic/write-tools.mjs';
import { grownPage } from '../logic/grow.mjs';
import { shownName, withFile, withoutFile } from '../logic/attachments.mjs';
import { MOST_CAPTION, photosToCaption, withCaption } from '../logic/captions.mjs';
import { withTitle } from '../logic/titles.mjs';
import { attachTo, showFiles } from '../components/attach.js';
import { ask } from '../components/ask.js';

// What Grow will do, asked in the popup before it does it: a new page beside this note, with its words. The note
// stays as it is.
const growWords = (scrap) => (scrap.kind === 'list' || scrap.kind === 'points'
  ? 'It makes a page beside this note for long writing. Every item comes with it, as a line. The note stays as it is.'
  : 'It makes a page beside this note for long writing, with its words. The note stays as it is.');

export function openScrap(id, ctx) {
  let scrap = ctx.get(id);
  if (!scrap) return null;
  const view = { reading: !ctx.typeNow && scrap.kind === 'page' && scrap.text.length > 0, open: '', armed: false };
  let typing = null;
  const sheet = openSheet({ html: scrapHtml(scrap, view), wide: scrap.kind === 'page', label: shownTitle(scrap) || 'Scrap', onClose: () => { flush(); ctx.onClose?.(); } });
  const iso = () => ctx.now().toISOString();

  // A page's words grow with what is written, so the whole page scrolls as one (never a small box inside it). So do
  // a note's with photos or files, whose box starts small so the photo sits close under it (Starky, 2026-12-07).
  // Only ever taller, so the page never jumps while he types.
  const fit = () => {
    const box = sheet.el.querySelector('#words');
    const grows = scrap.kind === 'page' || scrap.files.length > 0;
    if (box && grows && box.scrollHeight > box.clientHeight) box.style.height = `${box.scrollHeight + 2}px`;
  };
  // A checklist item wraps onto as many lines as its words need, so it never runs off the screen (Starky, 2026-12-07).
  const sizeItem = (field) => { field.style.height = 'auto'; field.style.height = `${field.scrollHeight}px`; };
  const sizeItems = () => sheet.el.querySelectorAll('.item-words, .file-caption, .title-words').forEach(sizeItem);
  const paint = () => { sheet.el.innerHTML = scrapHtml(scrap, view); sheet.setWide(scrap.kind === 'page'); fit(); sizeItems(); showFiles(sheet.el, ctx.store?.()); };
  const keep = async (next, said) => {
    scrap = next;
    paint();
    try { await ctx.save(scrap); if (said) toast(said); } catch (error) { toast(error.message, true); }
  };
  async function flush() {
    if (!typing) return;
    if (!ctx.get(scrap.id)) { clearTimeout(typing.timer); typing = null; return; } // thrown away (Undo on Grow)
    clearTimeout(typing.timer);
    const { text, from } = typing;
    typing = null;
    const next = edited(scrap, text, ctx.now());
    if (next === scrap) return;
    const kindChanged = next.kind !== scrap.kind;
    scrap = next;
    if (kindChanged) {
      sheet.el.querySelector('.scrap-top').outerHTML = topHtml(scrap, { open: view.open === 'kind' });
      sheet.setWide(scrap.kind === 'page');
    }
    const list = sheet.el.querySelector('.items');
    if (list && from !== 'item') list.outerHTML = checklistHtml(scrap, view) || '<span></span>';
    try { await ctx.save(scrap); } catch (error) { toast(error.message, true); }
  }

  sheet.el.addEventListener('input', (event) => {
    if (event.target.matches?.('.item-words, .file-caption, .title-words')) sizeItem(event.target);
    const item = event.target.closest('.item-words[data-line]');
    if (event.target.id !== 'words' && !item) return;
    const before = typing?.text ?? scrap.text;
    if (!typing) typing = { text: '', timer: null, from: '' };
    typing.from = item ? 'item' : 'box';
    typing.text = item ? setItemText(before, Number(item.dataset.line), item.value) : event.target.value;
    if (!item) fit();
    clearTimeout(typing.timer);
    typing.timer = setTimeout(flush, 500);
  });

  // The cursor into one item after the sheet is drawn again (-1: the Add an item row).
  const focusItem = (index) => {
    const field = sheet.el.querySelector(index >= 0 ? `.item-words[data-line="${index}"]` : '.item-words[data-add]');
    if (field) { field.focus(); field.setSelectionRange(field.value.length, field.value.length); }
  };
  const addFrom = async (field) => {
    const words = field.value.trim();
    if (!words) return;
    field.value = '';
    await flush();
    const next = appendItem(scrap.text, words);
    keep({ ...scrap, text: next.text, changed: iso() });
    focusItem(-1);
  };
  sheet.el.addEventListener('keydown', async (event) => {
    // A caption or a title is one line: Return keeps it (by leaving the box).
    if (event.target.matches?.('.file-caption, .title-words') && event.key === 'Enter' && !event.isComposing) { event.preventDefault(); return event.target.blur(); }
    const field = event.target.closest('.item-words');
    if (!field || event.isComposing) return;
    // Shift-Return goes to the next line in the same item, as everywhere (Starky, 2026-12-07); Return makes a new item.
    if (event.key === 'Enter' && event.shiftKey) return undefined;
    if (event.key === 'Enter') {
      event.preventDefault();
      if (field.dataset.add !== undefined) return addFrom(field);
      await flush();
      const next = addItemAfter(scrap.text, Number(field.dataset.line));
      keep({ ...scrap, text: next.text, changed: iso() });
      return focusItem(next.index);
    }
    if (event.key === 'Backspace' && field.value === '' && field.dataset.line !== undefined) {
      event.preventDefault();
      await flush();
      const next = dropItem(scrap.text, Number(field.dataset.line));
      keep({ ...scrap, text: next.text, changed: iso() });
      return focusItem(next.index);
    }
  });
  sheet.el.addEventListener('focusout', (event) => {
    if (event.target.matches?.('.item-words[data-add]')) addFrom(event.target);
  });

  sheet.el.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.target;
    const value = form.querySelector('input').value.trim();
    await flush();
    if (form.dataset.own === 'note') return keep({ ...scrap, becameNote: value, changed: iso() }, value ? 'Kept where it lives now.' : 'Cleared.');
  });

  // The folded done items stay open or closed as he left them while the sheet is drawn again.
  // Attach: the picked photos and files join the note (made ready and kept by ui/components/attach.js).
  sheet.el.addEventListener('change', async (event) => {
    // A caption keeps as he leaves its box. The box already shows it, so nothing is drawn again (a press he is making
    // on a button lands where he aimed).
    if (event.target.matches('.file-caption')) {
      const next = withCaption(scrap, event.target.dataset.caption, event.target.value, iso());
      if (next === scrap) return;
      scrap = next;
      try { await ctx.save(scrap); toast(event.target.value.trim() ? 'Caption kept.' : 'Caption taken off.'); } catch (error) { toast(error.message, true); }
      return;
    }
    // His own title keeps the same way (Starky, 2026-12-07).
    if (event.target.matches('.title-words')) {
      await flush();
      const next = withTitle(scrap, event.target.value, iso());
      if (next === scrap) return;
      scrap = next;
      try { await ctx.save(scrap); toast(scrap.title ? 'Title kept.' : 'Title taken off.'); } catch (error) { toast(error.message, true); }
      return;
    }
    if (!event.target.matches('.file-pick')) return;
    const files = [...event.target.files];
    if (!files.length) return;
    await flush();
    const next = await attachTo(scrap, files, ctx.store(), iso(), (why) => toast(why, true));
    const added = next.files.length - (scrap.files?.length ?? 0);
    const photos = photosToCaption(scrap, next);
    if (added) await keep(next, added === 1 ? 'Added to the note.' : `Added ${added} files to the note.`);
    // A photo added to a note that already had words is offered a caption of its own (Starky, 2026-12-07).
    for (const name of photos) {
      const got = await ask({ title: 'Add a caption to this photo?', words: 'A line about this photo. It sits under it, in the note and on the card.',
        photo: name, field: { label: 'Caption', placeholder: 'What this photo is', most: MOST_CAPTION, oneLine: true }, yes: 'Add caption', no: 'Not now' },
      { onShow: (el) => showFiles(el, ctx.store?.()) });
      if (got.ok && got.text) await keep(withCaption(scrap, name, got.text, iso()), 'Caption added.');
    }
  });
  sheet.el.addEventListener('toggle', (event) => { if (event.target.matches?.('.ticked')) view.doneOpen = event.target.open; }, true);
  // The writing tools keep the cursor in the words (and the keyboard up on a phone).
  sheet.el.addEventListener('mousedown', (event) => { if (event.target.closest('.write-tool')) event.preventDefault(); });
  sheet.el.addEventListener('click', async (event) => {
    const hit = event.target.closest('button');
    if (!hit || hit.type === 'submit') return;
    if (hit.dataset.tool) {
      const box = sheet.el.querySelector('#words');
      const got = applyTool(hit.dataset.tool, box.value, box.selectionStart, box.selectionEnd);
      box.value = got.value;
      box.focus();
      box.setSelectionRange(got.start, got.end);
      box.dispatchEvent(new Event('input', { bubbles: true }));
      return undefined;
    }
    await flush();
    const act = hit.dataset.act;
    if (act !== 'bin') view.armed = false;
    if (hit.dataset.tick !== undefined) return keep({ ...scrap, text: toggleItem(scrap.text, Number(hit.dataset.tick)), changed: iso() });
    if (act === 'move' || act === 'kind') {
      view.open = view.open === act ? '' : act;
      paint();
      // The shelves show at the top of the note, so bring them into view (Move is at the bottom).
      return view.open === 'move' ? sheet.el.querySelector('.move-panel')?.scrollIntoView?.({ block: 'nearest' }) : undefined;
    }
    if (hit.dataset.kind) {
      const kind = hit.dataset.kind;
      view.open = '';
      view.reading = false;
      if (kind === scrap.kind) return paint();
      return keep({ ...scrap, kind, text: wordsForKind(scrap.text, kind), changed: iso() }, `It is ${KIND_WORDS[CUTS[kind]]} now.`);
    }
    if (hit.dataset.shelf !== undefined) { view.open = ''; return keep(moveTo(scrap, hit.dataset.shelf), hit.dataset.shelf ? `Moved to ${hit.dataset.shelf}.` : 'STKRS sorts it again.'); }
    if (hit.dataset.became) {
      const what = hit.dataset.became;
      const had = scrap.became.includes(what);
      // Picking a phase opens the box for where it lives now, cursor in it (he can leave it empty).
      view.askWhere = !had;
      await keep(had ? dropBecame(scrap, what, iso()) : addBecame(scrap, what, iso()), had ? `Took off ${labelOf(what).toLowerCase()}.` : `Next phase: ${labelOf(what).toLowerCase()}.`);
      if (!had) sheet.el.querySelector('#became-note')?.focus();
      return undefined;
    }
    if (act === 'close') return sheet.close();
    if (act === 'attach') return sheet.el.querySelector('.file-pick')?.click();
    if (act === 'unfile') {
      const name = event.target.closest('[data-file]').dataset.file;
      await keep(withoutFile(scrap, name, iso()));
      // Taken off the note only: the file itself stays in his notes folder, so Undo puts it straight back.
      return toast(`Took off ${shownName(name)}.`, false, { label: 'Undo', run: () => keep(withFile(scrap, name, iso())) });
    }
    if (act === 'pin') return keep({ ...scrap, pinned: !scrap.pinned, changed: iso() }, scrap.pinned ? 'Unpinned.' : 'Pinned to the top of its shelf.');
    if (act === 'read') { view.reading = !view.reading; return paint(); }
    if (act === 'grow') {
      const sure = await ask({ title: 'Grow this note into a page?', words: growWords(scrap), yes: 'Grow it', no: 'Not now' });
      if (!sure.ok) return undefined;
      const page = grownPage(scrap, ctx.all(), { date: ctx.now() });
      try { await ctx.save(page); } catch (error) { return toast(error.message, true); }
      const note = scrap.id;
      ctx.open(page.id);
      // Undo throws the new page away and opens the note again (it was never changed).
      const undo = async () => { await ctx.remove(page.id); ctx.open(note); };
      return toast('A new page, beside the note.', false, { label: 'Undo', run: undo });
    }
    if (act === 'moved') { await keep(moveOn(scrap, iso()), 'Done. It lives on in Routes.'); return sheet.close(); }
    if (act === 'back') return keep(bringBack(scrap, iso()), 'Back on the wall.');
    if (act === 'archive') {
      // Asks for a note to file it with (Starky, 2026-12-07); he can leave the box empty.
      const put = await ask({ title: 'Archive this note?', words: 'Leave a note with it if you like: what it did, or why you are putting it away. It stays with the note, even if you bring it back.',
        field: { label: 'A note to file it with', value: scrap.filedNote, placeholder: 'What it did, or why it is put away' }, yes: 'Archive', no: 'Not now' });
      if (!put.ok) return undefined;
      await keep(archive(scrap, iso(), put.text), 'Archived. Find it in Options, under Archive.');
      return sheet.close();
    }
    if (act === 'restore') return keep(unarchive(scrap, iso()), scrap.movedOn ? 'Out of the archive, back in Routes.' : 'Back on the wall.');
    if (act === 'bin') {
      if (!view.armed) { view.armed = true; return paint(); } // Sure? on the red bin says it; no line at the bottom
      sheet.close();
      await ctx.remove(scrap.id);
      return toast('Thrown away.');
    }
  });

  fit();
  sizeItems();
  showFiles(sheet.el, ctx.store?.());
  // A typed list ("- milk") becomes tickable the first time it is opened as a list.
  if (scrap.kind === 'list' && asChecklist(scrap.text) !== scrap.text) keep({ ...scrap, text: asChecklist(scrap.text), changed: iso() });
  // Pressed on the wall: ready to type at once, at the end of the words (or in Add an item on a checklist).
  if (ctx.typeNow) {
    const box = sheet.el.querySelector('.item-words[data-add]') || sheet.el.querySelector('#words');
    if (box) { box.focus(); box.setSelectionRange(box.value.length, box.value.length); }
  }
  return sheet;
}
