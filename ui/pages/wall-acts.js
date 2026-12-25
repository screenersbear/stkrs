// Presses on the wall's cards that do not open the card (moved out of app.js to keep it short), and the Archive popup
// that both an open note and a card's press-and-hold ask with.
// ctx: { get(id), save(scrap), store() }
import { attachTo, storeFiles } from '../components/attach.js';
import { ask } from '../components/ask.js';
import { archive, BECAME, shortLabel, unarchive } from '../logic/became.mjs';
import { addUpdate, logFiles } from '../logic/page-log.mjs';
import { withPhaseLines } from '../logic/thread.mjs';
import { toast } from '../components/toast.js';

// An update kept from a page's card on the wall (ui/components/card-log.js), as in the open page.
export async function logFromWall(ctx, id, words, files) {
  const found = ctx.get(id);
  if (!found) return;
  const page = withPhaseLines(found, ctx.all(), new Date());
  const names = files.length ? await storeFiles(page, files, ctx.store(), (why) => toast(why, true), logFiles(page.text)) : [];
  const now = new Date();
  const text = addUpdate(page.text, { words, files: names }, now);
  if (text === page.text) return;
  try { await ctx.save({ ...page, text, changed: now.toISOString() }); toast('Update kept.'); } catch (error) { toast(error.message, true); }
}

// The pin on a card: pins or unpins it where it is, without opening it.
export async function pinFromWall(ctx, id) {
  const note = ctx.get(id);
  if (!note) return;
  try { await ctx.save({ ...note, pinned: !note.pinned, changed: new Date().toISOString() }); toast(note.pinned ? 'Unpinned.' : 'Pinned to the top.'); } catch (error) { toast(error.message, true); }
}

// Archive (Starky, 2026-12-07, handoff item 8C: the one way to close): what it became, where it went, and a file. Nothing
// in it is needed; it all stays with the note, even if he brings it back. Gives the note archived, or null for Not now.
// newest(): the note as it is once he answers (another device may have changed it while the popup was up).
export async function askArchive(scrap, store, now, newest = () => scrap) {
  const theirs = scrap.became.filter((w) => !BECAME.some((b) => b.id === w)).map((w) => ({ id: w, label: shortLabel(w), on: true }));
  const put = await ask({ title: 'Archive this note?',
    choices: { heading: 'What did it become?', items: [...BECAME.map((b) => ({ id: b.id, label: shortLabel(b.id), on: scrap.became.includes(b.id) })), ...theirs] },
    field: { heading: 'Where did it go?', label: 'Where did it go?', value: scrap.filedNote || scrap.becameNote, placeholder: 'A link, a place or a date', oneLine: true },
    file: { label: 'Add a file' }, yes: 'Archive', no: 'Not now' });
  if (!put.ok) return null;
  const next = put.files.length ? await attachTo(newest(), put.files, store, now, (why) => toast(why, true)) : newest();
  return archive(next, now, put.text, put.picked);
}

// Archive, asked and done, with Undo (2026-12-24: bringing one back took five presses). save(next): keeps it.
export async function archiveNote(scrap, ctx, save) {
  const iso = () => ctx.now().toISOString();
  const newest = () => ctx.get(scrap.id) ?? scrap;
  const next = await askArchive(scrap, ctx.store(), iso(), newest);
  if (!next) return false;
  const pinned = newest().pinned;
  try { await save(next); } catch (error) { toast(error.message, true); return false; }
  const undo = async () => { try { await ctx.save({ ...unarchive(newest(), iso()), pinned }); toast('Back on the wall.'); } catch (error) { toast(error.message, true); } };
  toast('Archived. It shows in Routes, and in Options under Archive.', false, { label: 'Undo', run: undo });
  return true;
}
