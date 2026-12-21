// One scrap, open. Typing saves by itself (a moment after he stops); every press answers with a toast.
// A checklist's items are typed straight into (Return adds one under it, Backspace in an empty one takes it away).
// ctx: { get(id), all() -> every scrap, save(scrap) -> Promise, remove(id) -> Promise, now() -> Date, open(id): open
// another scrap in its place, onClose(), typeNow: put the cursor in the words straight away, inside: an element to dock
// it in (the notebook's page column on the Mac) }
import { openSheet } from '../components/sheet.js';
import '../components/page-words.js'; // a page's words, written as they look
import { toast } from '../components/toast.js';
import { checklistHtml, scrapHtml, topHtml } from '../logic/scrap-html.mjs';
import { KIND_WORDS, CUTS, tintHex, TINTS, withTint } from '../logic/dots.mjs';
import { edited } from '../logic/ids.mjs';
import { toggleItem, shownTitle, asChecklist, wordsForKind } from '../logic/words.mjs';
import { showPageTab } from '../components/page-tabs.js';
import { addItemAfter, addItemBefore, appendItem, dropItem, setItemText } from '../logic/item-edits.mjs';
import { moveTo } from '../logic/sort.mjs';
import { unarchive } from '../logic/became.mjs';
import { askArchive } from './wall-acts.js';
import { phasePressed } from './phase.js';
import { applyTool } from '../logic/write-tools.mjs';
import { turnToPage } from '../logic/thread.mjs';
import { shownName, withFile, withoutFile } from '../logic/attachments.mjs';
import { MOST_CAPTION, photosToCaption, withCaption } from '../logic/captions.mjs';
import { withTitle } from '../logic/titles.mjs';
import { withWords } from '../logic/page-log.mjs';
import { roomBelow } from '../logic/jot.mjs';
import { attachTo, showFiles } from '../components/attach.js';
import { ask } from '../components/ask.js';
import { projectsOf } from '../logic/projects.mjs';
import { moveToProject } from './projects.js';

// What Page will do, asked in the popup before it does it (handoff 21, Starky: "don't drop the confirm box"): the note
// itself becomes a page, where it is.
const pageWords = (scrap) => (scrap.kind === 'list' || scrap.kind === 'points'
  ? 'It becomes a page for long writing, with its words. It stays where it is. Every item comes with it, as a line.'
  : 'It becomes a page for long writing, with its words. It stays where it is.');

export function openScrap(id, ctx) {
  let scrap = ctx.get(id);
  if (!scrap) return null;
  // projects: his projects, for Move (read each time Move opens). ask: the phase being asked about (handoff 12);
  // offer: the stage offer on a page just made for a phase (12B); scraps: every scrap, for the thread its page is in.
  // docked: open beside a project's notebook list on the Mac (handoff 16: Writing / Log tabs there).
  // move: opened by Move in a held card's options (Starky, 2026-12-21), so Move shows at once and the note closes once moved.
  const view = { docked: !!ctx.inside, open: ctx.move ? 'move' : '', armed: false, projects: ctx.move ? projectsOf(ctx.all()) : [], ask: '', off: '', offer: ctx.offer ?? null, get scraps() { return ctx.all(); },
    projectName: projectsOf(ctx.all()).find((p) => p.id === scrap.project)?.title ?? '' }; // its project, named over the shelf
  let typing = null;
  const sheet = openSheet({ html: scrapHtml(scrap, view), wide: scrap.kind === 'page', label: shownTitle(scrap) || 'Scrap', inside: ctx.inside, onClose: () => { flush(); ctx.onClose?.(); } });
  sheet.el.classList.add('note'); // the Mac opens a note as a popup in the middle (scrap.css)
  import('../components/take-plus.js').then((m) => m.wireTake(sheet, ctx, () => scrap)); // highlight, plus: a new note (handoff 24)
  const iso = () => ctx.now().toISOString();

  // The words grow with what is written, so the whole note scrolls as one, never a small box inside it. A note with
  // photos or files starts small so the photo sits close under it (Starky, 2026-12-07); a plain note's box reaches
  // down to the buttons (Starky, 2026-12-16: cut off halfway down the phone). Only ever taller while he types.
  const fit = () => {
    const box = sheet.el.querySelector('#words');
    if (!box) return;
    const body = box.parentElement;
    if (body.classList.contains('sheet-body') && box === body.lastElementChild) {
      box.style.minHeight = `${roomBelow({ height: body.clientHeight, top: box.offsetTop - body.offsetTop, foot: parseFloat(getComputedStyle(body).paddingBottom) })}px`;
    }
    if (box.scrollHeight > box.clientHeight) box.style.height = `${box.scrollHeight + 2}px`;
  };
  sheet.el.addEventListener('fit', fit); // the screen or the keyboard changed (ui/components/sheet.js)
  // A checklist item wraps onto as many lines as its words need, so it never runs off the screen (Starky, 2026-12-07).
  const sizeItem = (field) => { field.style.height = 'auto'; field.style.height = `${field.scrollHeight}px`; };
  const sizeItems = () => sheet.el.querySelectorAll('.item-words, .file-caption, .title-words, .log-text, .log-words').forEach(sizeItem);
  // "Add an update" lives with the log only (handoff item 11): top of the log column on the Mac; on the phone, pinned
  // at the sheet's foot on the Log tab alone, in the buttons' place. Presses are wired on the whole sheet.
  const barPinned = () => {
    const phone = document.documentElement.classList.contains('phone');
    const bar = phone ? sheet.el.querySelector('.page-log .log-add') : null;
    if (bar) sheet.el.querySelector('.sheet-body').after(bar);
    sheet.el.classList.toggle('on-log', scrap.kind === 'page' && view.tab === 'log');
  };
  const tinted = () => sheet.el.style.setProperty('--paper', tintHex(scrap)); // his color for the note, or the plain paper
  tinted();
  const paint = () => { sheet.el.innerHTML = scrapHtml(scrap, view); tinted(); barPinned(); sheet.setWide(scrap.kind === 'page'); fit(); sizeItems(); showFiles(sheet.el, ctx.store?.()); };
  const moved = () => (ctx.move ? sheet.close() : undefined); // back to the wall when Move came from it
  const keep = async (next, said) => {
    scrap = next;
    paint();
    try { await ctx.save(scrap); if (said) toast(said); } catch (error) { toast(error.message, true); }
  };
  async function flush() {
    if (!typing) return;
    if (!ctx.get(scrap.id)) { clearTimeout(typing.timer); typing = null; return; } // thrown away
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
    if (event.target.matches?.('.item-words, .file-caption, .title-words, .log-text, .log-words')) sizeItem(event.target);
    const item = event.target.closest('.item-words[data-line]');
    if (event.target.id !== 'words' && !item) return;
    const before = typing?.text ?? scrap.text;
    if (!typing) typing = { text: '', timer: null, from: '' };
    typing.from = item ? 'item' : 'box';
    // A page's box holds only the writing above its log (ui/logic/page-log.mjs), so the log is kept as it is.
    const box = scrap.kind === 'page' ? withWords(before, event.target.value) : event.target.value;
    typing.text = item ? setItemText(before, Number(item.dataset.line), item.value) : box;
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
      // The caret before the first letter: the item moves down one and he types on the new one where it was.
      const atStart = field.value && field.selectionStart === 0 && field.selectionEnd === 0;
      const next = (atStart ? addItemBefore : addItemAfter)(scrap.text, Number(field.dataset.line));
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
  // The log's wiring loads when a note is first opened, so the wall opens as fast as before (ui/pages/page-log.js).
  import('./page-log.js').then(({ wireLog }) => wireLog(sheet.el, { get: () => scrap, keep, flush, now: ctx.now, store: () => ctx.store(), say: (why) => toast(why, true),
    quiet: async (next, said) => { scrap = next; try { await ctx.save(scrap); toast(said); } catch (error) { toast(error.message, true); } } }));
  sheet.el.addEventListener('focusout', (event) => {
    if (event.target.matches?.('.item-words[data-add]')) addFrom(event.target);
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
    if (scrap.kind === 'page' && view.open === 'phase' && !event.target.closest('.picks, .tring')) { view.open = ''; if (!hit) return paint(); } // the choices fold on a press elsewhere (handoff 14)
    if (!hit || hit.type === 'submit') return;
    if (hit.dataset.pageTab) { view.tab = hit.dataset.pageTab; showPageTab(sheet.el, view.tab); return barPinned(); } // Writing / Log
    if (hit.dataset.tool) {
      const box = sheet.el.querySelector('#words');
      if (box.useTool) return box.useTool(hit.dataset.tool); // a page (ui/components/page-words.js)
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
    if (act === 'move' || act === 'kind' || act === 'phase' || act === 'color' || act === 'more') {
      view.open = view.open === act ? '' : act;
      view.projects = projectsOf(ctx.all());
      paint();
      // The shelves show at the top of the note, so bring them into view (Move is at the bottom). Color opens at the foot.
      return view.open === 'move' ? sheet.el.querySelector('.move-panel')?.scrollIntoView?.({ block: 'nearest' }) : undefined;
    }
    if (hit.dataset.kind) {
      const kind = hit.dataset.kind;
      view.open = '';
      if (kind === scrap.kind) return paint();
      return keep({ ...scrap, kind, text: wordsForKind(scrap.text, kind), changed: iso() }, `It is ${KIND_WORDS[CUTS[kind]]} now.`);
    }
    if (act === 'update' || act === 'project' || act === 'to-project') { view.open = ''; return import('./page-acts.js').then((m) => m.pagePressed(act, { scrap, view, ctx, paint, sheet })); } // handoff 22
    if (hit.dataset.into !== undefined) { // a project, back to the main wall, or a new project (handoff 8A)
      view.open = '';
      const [next, said] = await moveToProject(scrap, hit.dataset.into, { all: ctx.all, save: ctx.save, now: ctx.now, from: document.documentElement.dataset.from });
      return keep(next, said).then(moved);
    }
    if (hit.dataset.shelf !== undefined) { view.open = ''; return keep(moveTo(scrap, hit.dataset.shelf), hit.dataset.shelf ? `Moved to ${hit.dataset.shelf}.` : 'STKRS sorts it again.').then(moved); }
    if (hit.dataset.tint !== undefined) { view.open = ''; return keep(withTint(scrap, hit.dataset.tint, iso()), `${TINTS.find((t) => t.id === hit.dataset.tint)?.name ?? 'Shelf'} color.`); }
    if (hit.dataset.pinStage !== undefined) { view.open = ''; return import('./stage-move.js').then((m) => m.stagePinPressed(hit.dataset.pinStage, { scrap, ctx, keep, iso })).then(moved); }
    const phase = phasePressed(hit, { scrap, view, ctx, keep, paint, sheet, iso, flush, get now() { return scrap; } }); // Next phase, its ask, the thread (handoff 12)
    if (phase !== false) return phase;
    if (act === 'close') return sheet.close();
    // Share's code loads only when pressed, so the wall opens as fast as before (ui/components/share.js).
    if (act === 'share') return import('../components/share.js').then(({ shareNote }) => shareNote(scrap, ctx.store?.()));
    if (act === 'attach') return sheet.el.querySelector('.file-pick')?.click();
    if (act === 'unfile') {
      const name = event.target.closest('[data-file]').dataset.file;
      await keep(withoutFile(scrap, name, iso()));
      // Taken off the note only: the file itself stays in his notes folder, so Undo puts it straight back.
      return toast(`Took off ${shownName(name)}.`, false, { label: 'Undo', run: () => keep(withFile(scrap, name, iso())) });
    }
    if (act === 'pin') return keep({ ...scrap, pinned: !scrap.pinned, changed: iso() }, scrap.pinned ? 'Unpinned.' : 'Pinned to the top of its shelf.');
    if (act === 'restore' || act === 'grow') view.open = ''; // More closes once one of its buttons is pressed
    if (act === 'grow') { // the Page ring (handoff 21): the note turns into a page in place
      const sure = await ask({ title: 'Turn this note into a page?', words: pageWords(scrap), yes: 'Make it a page', no: 'Not now' });
      if (!sure.ok) return paint();
      const was = scrap;
      const turned = turnToPage(scrap, { date: ctx.now() });
      await keep(turned);
      // Undo turns it back into the note it was, while nothing has been written since.
      const undo = async () => { await flush(); // words still being typed count as written
        return ctx.get(was.id)?.changed === turned.changed && scrap.changed === turned.changed ? keep(was, 'Back to a note.') : toast('It has changed since, so it stays a page.', true); };
      return toast('Now a page.', false, { label: 'Undo', run: undo });
    }
    if (act === 'archive') { // the one way to close (handoff 8C), asked as on the wall's press-and-hold (wall-acts.js)
      const next = await askArchive(scrap, ctx.store(), iso());
      if (!next) return undefined;
      await keep(next, 'Archived. It shows in Routes, and in Options under Archive.');
      return sheet.close();
    }
    if (act === 'restore') return keep(unarchive(scrap, iso()), 'Back on the wall.');
    if (act === 'bin') {
      if (!view.armed) { view.armed = true; return paint(); } // Sure? on the red bin says it; no line at the bottom
      sheet.close();
      await ctx.remove(scrap.id);
      return toast('Thrown away.');
    }
  });

  barPinned();
  fit();
  sizeItems();
  showFiles(sheet.el, ctx.store?.());
  // A typed list ("- milk") becomes tickable the first time it is opened as a list.
  if (scrap.kind === 'list' && asChecklist(scrap.text) !== scrap.text) keep({ ...scrap, text: asChecklist(scrap.text), changed: iso() });
  // Pressed on the wall: ready to type at once, at the end of the words. A checklist opens at its top, with nothing
  // picked (Starky, 2026-12-09: "always open to the top of a list, not the bottom"; Add an item is at its foot).
  if (ctx.typeNow && scrap.kind !== 'list') {
    const box = sheet.el.querySelector('.item-words[data-add]') || sheet.el.querySelector('#words');
    if (box?.toEnd) box.toEnd();
    else if (box) { box.focus(); box.setSelectionRange(box.value.length, box.value.length); }
  }
  return sheet;
}
