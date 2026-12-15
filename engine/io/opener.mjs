// OPENING SOMETHING ON THIS COMPUTER for him: GitHub's page for a new phone key, or the notes folder in Finder (File
// Explorer on the PC). Only these two, so nothing else can ask the engine to open anything. The demo and the tests get a
// stand-in that only notes what it was asked (engine/demo.mjs), so no test ever opens a real page or window.
import { run } from './run.mjs';
import { NEW_KEY_URL } from '../../ui/logic/pair.mjs';
import { opened, openerOf } from '../logic/platform.mjs';

// Opens one thing with this computer's own app: true when it did.
export async function openHere(target, platform = process.platform, runner = run) {
  const how = openerOf(platform, target);
  return opened(how, (await runner(how.cmd, how.args)).code);
}

export function makeOpener(notesDir, openIt = openHere) {
  return async (what) => {
    if (what === 'new-key') return openIt(NEW_KEY_URL);
    if (what === 'folder') return openIt(notesDir);
    return false;
  };
}
