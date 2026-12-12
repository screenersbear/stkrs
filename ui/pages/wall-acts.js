// Two presses on the wall's cards that do not open the card (moved out of app.js to keep it short).
// ctx: { get(id), save(scrap), store() }
import { storeFiles } from '../components/attach.js';
import { addUpdate, logFiles } from '../logic/page-log.mjs';
import { toast } from '../components/toast.js';

// An update kept from a page's card on the wall (ui/components/card-log.js), as in the open page.
export async function logFromWall(ctx, id, words, files) {
  const page = ctx.get(id);
  if (!page) return;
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
