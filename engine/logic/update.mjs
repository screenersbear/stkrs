// THE MAC APP UPDATES ITSELF (Starky, 2026-12-17: "update itself."), its plain rules. engine/update.mjs looks at GitHub
// and bin/stkrs-updater.mjs puts a newer STKRS in place. Pure: no files, no programs, no clock.
import { join } from 'node:path';

export const REPO_URL = 'https://github.com/screenersbear/stkrs.git'; // public: no sign-in needed to read it
export const LOOK_EVERY_MS = 5 * 60_000; // a look at GitHub every five minutes
export const SILENT_MS = 30 * 60_000; // a page that has said nothing this long is not being used (or did not start)
export const SKIP_MS = 24 * 3_600_000; // a version that did not start here is tried again a day later

// Where the updater keeps its few files, all in Application Support/stkrs (support: that folder).
export function updateFiles(support) {
  const at = (...names) => join(String(support ?? ''), ...names);
  return {
    source: at('source'), // its own copy of the code, so it never touches ~/Developer/stkrs, where changes are made
    version: at('version.txt'), // the commit installed (Setup.command writes it)
    running: at('running.txt'), // the commit the engine that last came up belongs to
    skip: at('skip.txt'), // a commit that did not start here
    updater: at('app', 'bin', 'stkrs-updater.mjs'),
    log: at('logs', 'update.log'),
    lock: at('updating.txt'), // the updater at work now (its process id): one at a time
  };
}

// Do these changed files (git's list, one a line) change the app, or only notes, tests and mockups?
export const changesApp = (names) => String(names ?? '').split('\n')
  .some((name) => /^(bin|engine|mac|scripts|ui)\/|^(Setup\.command|package\.json)$/.test(name.trim()));

// The version to leave alone for now: the one in skip.txt, for a day after it was written (ageMs), else none.
export const skipped = (text, ageMs) => (Number(ageMs) < SKIP_MS ? String(text ?? '').trim() : '');

// May an update go ahead without the page saying so? Only when the page has been silent for long and nothing in it was
// half written the last time it spoke.
export const mayGoAlone = ({ ready, silentMs, half }) => !!ready && !half && Number(silentMs) >= SILENT_MS;

// What the menu bar says about updates ('' when there is nothing to say).
export function updateWords({ ready = '', skip = '' } = {}) {
  if (ready) return 'Update ready: it goes in when STKRS is not in use';
  return skip ? 'The last update did not start here, so it was put back' : '';
}
