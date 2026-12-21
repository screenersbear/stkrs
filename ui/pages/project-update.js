// A PROJECT UPDATE FROM THE GREEN BOX (handoff 27, Starky, 2026-12-21: "what if we add update to the 'add something' bar
// instead?"). Update on in the phone's opened box: Save keeps the words and any photos or files as an update of the
// project itself, the same kind the Mac's Stages bar makes (ui/pages/page-log.js): dated by the app, in the project's
// log, so it shows under the current stage on the phone and the Mac. Loaded on the first such Save.
// ctx: { get(id), save(scrap), store(), now() } from ui/app.js.
import { storeFiles } from '../components/attach.js';
import { toast } from '../components/toast.js';
import { addUpdate, logFiles } from '../logic/page-log.mjs';

export async function keepProjectUpdate(project, words, files, ctx) {
  const now = project && ctx.get(project.id);
  if (!now) return toast('Open a project to add an update to it.', true);
  try {
    const kept = files?.length ? await storeFiles(now, files, ctx.store(), (why) => toast(why, true), logFiles(now.text)) : [];
    const text = addUpdate(now.text, { words, files: kept }, ctx.now());
    if (text === now.text) return undefined; // no words, and no file could be kept
    await ctx.save({ ...now, text, changed: ctx.now().toISOString() });
    return toast('Project update kept.');
  } catch (error) {
    return toast(error.message, true);
  }
}
