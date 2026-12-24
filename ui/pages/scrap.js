// One scrap, open. Typing saves by itself (a moment after he stops); every press answers with a toast.
// The typing itself is in ui/pages/note-typing.js.
// ctx: { get(id), all() -> every scrap, save(scrap) -> Promise, remove(id) -> Promise, now() -> Date, open(id): open
// another scrap in its place, onClose(), typeNow: put the cursor in the words straight away, inside: an element to dock
// it in (the notebook's page column on the Mac) }
import { openSheet } from '../components/sheet.js';
import '../components/page-words.js'; // a page's words, written as they look
import { toast } from '../components/toast.js';
import { scrapHtml } from '../logic/scrap-html.mjs';
import { KIND_WORDS, CUTS, tintHex, TINTS, withTint } from '../logic/dots.mjs';
import { toggleItem, shownTitle, asChecklist } from '../logic/words.mjs';
import { showPageTab } from '../components/page-tabs.js';
import { moveTo } from '../logic/sort.mjs';
import { unarchive } from '../logic/became.mjs';
import { archiveNote } from './wall-acts.js';
import { binnedSaid } from '../components/bin-undo.js';
import { phasePressed } from './phase.js';
import { applyTool } from '../logic/write-tools.mjs';
import { turnToPage, withPhaseLines } from '../logic/thread.mjs';
import { shownName, withFile, withoutFile } from '../logic/attachments.mjs';
import { MOST_CAPTION, photosToCaption, withCaption } from '../logic/captions.mjs';
import { withTitle } from '../logic/titles.mjs';
import { roomBelow } from '../logic/jot.mjs';
import { attachTo, showFiles } from '../components/attach.js';
import { keepsUpdate, updateSent, waitingUpdate } from '../components/log-draft.js';
import { ask } from '../components/ask.js';
import { isProject, projectsFor } from '../logic/projects.mjs';
import { asKind } from '../logic/change-kind.mjs';
import { moveToProject } from './projects.js';
import { fromCopy, takesNewer } from './open-copy.js';
import { wireTyping } from './note-typing.js';
import { holdPlace } from '../components/hold-place.js';

// What Page will do, asked before it does it (handoff 21, Starky: "don't drop the confirm box").
const pageWords = (scrap) => (scrap.kind === 'list' || scrap.kind === 'points'
  ? 'It becomes a page for long writing, with its words. It stays where it is. Every item comes with it, as a line.'
  : 'It becomes a page for long writing, with its words. It stays where it is.');

export function openScrap(id, page) {
  const ctx = fromCopy(page, id);
  let scrap = ctx.get(id);
  if (!scrap) return null;
  // projects: his projects, for Move (read each time Move opens). ask: the phase being asked about (handoff 12);
  // offer: the stage offer on a page just made for a phase (12B); scraps: every scrap, for the thread its page is in.
  // docked: open beside a project's notebook list on the Mac (handoff 16: Writing / Log tabs there).
  // move: opened by Move in a held card's options (Starky, 2026-12-21), so Move shows at once and the note closes once moved.
  const view = { docked: !!ctx.inside, open: ctx.move ? 'move' : '', armed: false, projects: ctx.move ? projectsFor(scrap, ctx.all()) : [], ask: '', off: '', offer: ctx.offer ?? '', get scraps() { return ctx.all(); } };
  const sheet = openSheet({ html: scrapHtml(scrap, view), wide: scrap.kind === 'page', label: shownTitle(scrap) || 'Note', inside: ctx.inside, onClose: () => { typing.stop(); ctx.onClose?.(); } });
  sheet.el.classList.add('note'); // the Mac opens a note as a popup in the middle (scrap.css)
  import('../components/note-extras.js').then((m) => m.wireExtras(sheet, ctx, () => scrap)); // the take plus (24), Done (28)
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
  const paint = () => {
    const back = holdPlace(sheet.el); // where he was: the scroll and the cursor stay (2026-12-24: Pin on a long page jumped to its top)
    sheet.el.innerHTML = scrapHtml(scrap, view); tinted(); barPinned(); waitingUpdate(sheet.el, scrap.id); sheet.setWide(scrap.kind === 'page'); fit(); sizeItems(); showFiles(sheet.el, ctx.store?.());
    back();
  };
  // Escape folds what is open inside the note first; the next one closes it (ui/components/sheet.js).
  sheet.el.addEventListener('stepback', (event) => {
    if (ctx.move || !(view.open || view.ask || view.off || view.armed)) return;
    event.preventDefault();
    Object.assign(view, { open: '', ask: '', off: '', armed: false });
    paint();
  });
  takesNewer(sheet, ctx, { typing: () => typing.busy(), show: (kept) => { scrap = kept; paint(); } });
  const moved = () => (ctx.move ? sheet.close() : undefined); // back to the wall when Move came from it
  const left = () => (view.docked ? sheet.close() : moved()); // out of the notebook's list: not beside it any more
  const keep = async (next, said) => {
    scrap = next;
    paint();
    try { await ctx.save(scrap); if (said) toast(said); } catch (error) { toast(error.message, true); }
  };
  const typing = wireTyping({ sheet, view, ctx, fit, sizeItem, keep, iso, tinted, get scrap() { return scrap; }, set scrap(next) { scrap = next; } }); // ui/pages/note-typing.js
  const { flush } = typing;
  // Undo of a change of kind: the note as it was, while nothing has been written since (words still being typed count).
  const backTo = async (was, made, said, no) => { await flush(); return ctx.get(was.id)?.changed === made.changed && scrap.changed === made.changed ? keep(was, said) : toast(no, true); };
  // The log's wiring loads when a note is first opened, so the wall opens as fast as before (ui/pages/page-log.js).
  import('./page-log.js').then(({ wireLog }) => wireLog(sheet.el, { get: () => scrap, ready: (page) => withPhaseLines(page, ctx.all(), ctx.now()), keep, flush, sent: () => updateSent(scrap.id), now: ctx.now, store: () => ctx.store(), say: (why) => toast(why, true),
    quiet: async (next, said) => { scrap = next; try { await ctx.save(scrap); toast(said); } catch (error) { toast(error.message, true); } } }));
  // Attach: the picked photos and files join the note (made ready and kept by ui/components/attach.js).
  sheet.el.addEventListener('change', async (event) => {
    // A caption keeps as he leaves its box; nothing is drawn again, so a press he is making lands where he aimed.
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
      if (next.text !== scrap.text) return keep(next, 'A long title goes on in the note.');
      const was = scrap;
      scrap = next;
      try { await ctx.save(scrap); toast(scrap.title ? 'Title kept.' : 'Title taken off.'); typing.shelved(was); } catch (error) { toast(error.message, true); }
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
      view.projects = projectsFor(scrap, ctx.all());
      paint();
      // The shelves show at the top of the note, so bring them into view.
      return view.open === 'move' ? sheet.el.querySelector('.move-panel')?.scrollIntoView?.({ block: 'nearest' }) : undefined;
    }
    if (hit.dataset.kind) {
      const was = scrap;
      const next = asKind(scrap, hit.dataset.kind, iso());
      view.open = '';
      if (next === was) return paint();
      await keep(next);
      return toast(`It is ${KIND_WORDS[CUTS[next.kind]]} now.`, false, { label: 'Undo', run: () => backTo(was, next, 'Back as it was.', 'It has changed since, so it stays as it is.') });
    }
    if (act === 'update' || act === 'project' || act === 'to-project') { view.open = ''; return import('./page-acts.js').then((m) => m.pagePressed(act, { scrap, view, ctx, paint, sheet, to: hit.dataset.to })); } // handoff 22
    if (act === 'to-source') { if (isProject(ctx.get(scrap.takenFrom))) sheet.close(); return ctx.open(scrap.takenFrom); } // where its words were taken from
    if (hit.dataset.into !== undefined) { // a project, back to the main wall, or a new project (handoff 8A)
      view.open = '';
      const [next, said] = await moveToProject(scrap, hit.dataset.into, { all: ctx.all, save: ctx.save, now: ctx.now, from: document.documentElement.dataset.from });
      return keep(next, said).then(left);
    }
    if (hit.dataset.shelf !== undefined) { view.open = ''; return keep(moveTo(scrap, hit.dataset.shelf), hit.dataset.shelf ? `Moved to ${hit.dataset.shelf}.` : 'STKRS sorts it again.').then(moved); }
    if (hit.dataset.tint !== undefined) { view.open = ''; return keep(withTint(scrap, hit.dataset.tint, iso()), `${TINTS.find((t) => t.id === hit.dataset.tint)?.name ?? 'Shelf'} color.`); }
    if (hit.dataset.pinStage !== undefined) { view.open = ''; return import('./stage-move.js').then((m) => m.stagePinPressed(hit.dataset.pinStage, { scrap, ctx, keep, iso })).then(left); }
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
    if (act === 'pin') return keep({ ...scrap, pinned: !scrap.pinned, changed: iso() }, scrap.pinned ? 'Unpinned.' : 'Pinned to the top.');
    if (act === 'restore' || act === 'grow') view.open = ''; // More closes once one of its buttons is pressed
    if (act === 'grow') { // the Page ring (handoff 21): the note turns into a page in place
      const sure = await ask({ title: 'Turn this note into a page?', words: pageWords(scrap), yes: 'Make it a page', no: 'Not now' });
      if (!sure.ok) return paint();
      const was = scrap;
      const turned = turnToPage(scrap, { date: ctx.now() });
      await keep(turned);
      return toast('Now a page.', false, { label: 'Undo', run: () => backTo(was, turned, 'Back to a note.', 'It has changed since, so it stays a page.') });
    }
    if (act === 'archive') { // the one way to close (handoff 8C), asked as on the wall's press-and-hold (wall-acts.js)
      return (await archiveNote(scrap, ctx, (next) => keep(next))) ? sheet.close() : undefined;
    }
    if (act === 'restore') return keep(unarchive(scrap, iso()), 'Back on the wall.');
    if (act === 'bin') {
      if (!view.armed) { view.armed = true; return paint(); } // Sure? on the red bin says it; no line at the bottom
      sheet.close();
      try { await ctx.remove(scrap.id); binnedSaid(ctx, [scrap]); } catch (error) { toast(error.message, true); }
      return undefined;
    }
  });

  barPinned();
  waitingUpdate(sheet.el, scrap.id);
  keepsUpdate(sheet.el, () => scrap.id);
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
