// A PROJECT UPDATE FROM THE GREEN BOX (handoff 27, Starky, 2026-12-21: "what if we add update to the 'add something' bar
// instead?"). Update on in the phone's opened box: Save keeps the words and any photos or files as an update of the
// project itself, the same kind the Mac's Stages bar makes (ui/pages/page-log.js): dated by the app, in the project's
// log, saying the stage he is on, so it shows there on the phone and the Mac. Loaded on the first such Save.
// Gives false when nothing was kept, so the box takes the words back.
// ctx: { get(id), save(scrap), store(), now() } from ui/app.js.
import { storeFiles } from '../components/attach.js';
import { toast } from '../components/toast.js';
import { addUpdate, logFiles } from '../logic/page-log.mjs';
import { stagesOf } from '../logic/stages.mjs';
import { hereIn } from '../components/stage-here.js';

export async function keepProjectUpdate(project, words, files, ctx) {
  const now = project && ctx.get(project.id);
  if (!now) { toast('Open a project to add an update to it.', true); return false; }
  try {
    const kept = files?.length ? await storeFiles(now, files, ctx.store(), (why) => toast(why, true), logFiles(now.text)) : [];
    const stage = stagesOf(now)[hereIn(now, ctx.all())]; // the stage he is on (29)
    const text = addUpdate(now.text, { words, files: kept, stage }, ctx.now());
    if (text === now.text) return false; // no words, and no file could be kept
    await ctx.save({ ...now, text, changed: ctx.now().toISOString() });
    toast(`Project update kept, in ${stage.name}.`);
    return true;
  } catch (error) {
    toast(error.message, true);
    return false;
  }
}
