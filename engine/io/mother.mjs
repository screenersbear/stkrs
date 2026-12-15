// THE TWO FILES STKRS KEEPS FOR OTHERS ON THIS COMPUTER, both outside the notes folder (on the PC, AppData\Local takes
// the place of ~/Library/Application Support, as it does for Mother for Windows):
//   Mother's connected folder: ~/Library/Application Support/shakusky-brain/connected/stkrs/
//     app.json (who it is) and notes.jsonl (one short lesson a line: what scraps became). Only written when Mother is
//     installed on this Mac (her connected folder is there); her own pause switch decides whether she reads it.
//   Its own status file: ~/Library/Application Support/stkrs/status.json (counts and the last sync, for App Hub).
import { appendFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { APP } from '../logic/mother-notes.mjs';
import { supportOf } from '../logic/platform.mjs';

export const SUPPORT = supportOf(process.platform, homedir(), process.env.LOCALAPPDATA);
export const CONNECTED = process.env.STKRS_CONNECTED_DIR ?? join(SUPPORT, 'shakusky-brain', 'connected');
export const OWN = process.env.STKRS_SUPPORT_DIR ?? join(SUPPORT, 'stkrs');

export function makeMother({ connected = CONNECTED, own = OWN } = {}) {
  const mine = join(connected, APP.id);
  const here = () => existsSync(connected);
  return {
    connected: here,
    introduce() {
      if (!here()) return false;
      mkdirSync(mine, { recursive: true });
      writeFileSync(join(mine, 'app.json'), `${JSON.stringify({ id: APP.id, name: APP.name, blurb: APP.blurb }, null, 2)}\n`);
      return true;
    },
    tell(notes) {
      if (!notes.length || !here()) return 0;
      mkdirSync(mine, { recursive: true });
      appendFileSync(join(mine, 'notes.jsonl'), notes.map((n) => `${JSON.stringify(n)}\n`).join(''));
      return notes.length;
    },
    writeStatus(status) {
      mkdirSync(own, { recursive: true });
      writeFileSync(join(own, 'status.json'), `${JSON.stringify(status, null, 2)}\n`);
    },
  };
}
