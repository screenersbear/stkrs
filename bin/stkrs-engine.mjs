#!/usr/bin/env node
// Starts STKRS' engine on this computer. The Mac app runs it and waits for the READY line, then shows that address; on
// the PC, bin/stkrs-keeper.mjs runs it and keeps that address for the window (windows/start.ps1).
//   node bin/stkrs-engine.mjs [--port 4380] [--token test] [--notes ~/Documents/STKRS] [--demo] [--app]
// --demo: made-up scraps kept in memory, nothing written, opened or sent (the browser tests and screenshots use it).
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../engine/server.mjs';
import { makeApp } from '../engine/app.mjs';
import { portFor } from '../engine/logic/ports.mjs';
import { machineOf, placeOf, supportOf } from '../engine/logic/platform.mjs';
import { updateFiles } from '../engine/logic/update.mjs';
import { git as gitIn } from '../engine/io/run.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const demo = args.includes('--demo');
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const token = flag('token', demo ? '' : randomBytes(18).toString('hex'));
const log = (line) => console.error(`[stkrs] ${new Date().toISOString()} ${line}`);

const inMacApp = !demo && args.includes('--app') && process.platform === 'darwin'; // only the installed Mac app updates itself
const support = join(supportOf(process.platform, homedir(), process.env.LOCALAPPDATA), 'stkrs');

let parts;
let updater = null;
let app; // made below; the sync beat refreshes its status file after each pull or push
if (demo) {
  const { makeDemo } = await import('../engine/demo.mjs');
  parts = makeDemo();
} else {
  const { makeFolderStore } = await import('../engine/folder-store.mjs');
  const { makeGitSync } = await import('../engine/sync.mjs');
  const { isClone } = await import('../engine/io/git.mjs');
  const { makeMother } = await import('../engine/io/mother.mjs');
  const { makeOpener } = await import('../engine/io/opener.mjs');
  const { makeShareOut } = await import('../engine/io/share-out.mjs');
  const { checkKeyOnGitHub } = await import('../engine/app.mjs');
  const { notesFolder } = await import('../engine/logic/folders.mjs');
  const notes = flag('notes', notesFolder(homedir(), existsSync));
  const store = makeFolderStore(notes);
  const syncs = existsSync(join(notes, '.git')) && (await isClone(notes));
  if (!syncs) log(`${notes} is not a copy of the sync repo yet: scraps stay on this computer until Setup makes it one.`);
  parts = { store, sync: syncs ? makeGitSync({ dir: notes, store, log, onSynced: () => app?.noteStatus(), place: placeOf(process.platform) }) : null, mother: makeMother(), opener: makeOpener(notes), shareOut: makeShareOut(), checkKey: checkKeyOnGitHub };
  if (inMacApp) {
    const { makeUpdater } = await import('../engine/update.mjs');
    // Apart from the app (detached), since the app and this engine are stopped for the update.
    updater = makeUpdater({ support, log, put: (sha) => spawn(process.execPath, [updateFiles(support).updater, sha], { detached: true, stdio: 'ignore' }).unref() });
  }
}
// The code as it was when this engine started (the PC's is a git clone; the Mac's restarts as a whole, window and all).
const build = demo ? '' : (await gitIn(root, ['rev-parse', 'HEAD'])).out.trim();
const machine = demo ? (flag('machine', 'mac') === 'pc' ? 'pc' : 'mac') : machineOf(process.platform);
app = makeApp({ ...parts, updater, demo, log, build, machine });
let routesFor;
if (demo) { // a fresh made-up world for each browser (see engine/server.mjs)
  const { makeDemo } = await import('../engine/demo.mjs');
  const worlds = new Map();
  routesFor = (id) => {
    if (!id) return app.routes;
    if (!worlds.has(id)) { if (worlds.size > 500) worlds.clear(); worlds.set(id, makeApp({ ...makeDemo(), demo, log, machine }).routes); }
    return worlds.get(id);
  };
}
// The version that came up, for the updater to see that an update took.
function sayRunning() {
  const files = updateFiles(support);
  try { writeFileSync(files.running, readFileSync(files.version)); } catch { /* not put in place by Setup */ }
}
startServer({ uiDir: join(root, 'ui'), routes: app.routes, routesFor, token, port: portFor({ flagged: flag('port'), app: args.includes('--app') }),
  onReady: (port) => { console.log(`READY http://127.0.0.1:${port}/${token ? `?k=${token}` : ''}`); if (updater) sayRunning(); } });
if (!demo) {
  app.introduce();
  app.noteStatus();
  parts.sync?.tick().then(() => parts.sync.loop());
  updater?.loop();
}
// Started by the app: when the app is gone, stop too, so two engines never write the folder at once.
const parent = process.ppid;
if (!demo && args.includes('--app')) setInterval(() => { if (process.ppid !== parent) process.exit(0); }, 5_000);
// On the PC the keeper starts the engine with --keeper <its pid>: when the keeper is gone, the engine stops too, so a
// new keeper never finds an old engine still syncing the same folder (Windows doesn't hand orphans on, as macOS does).
const keeper = Number(flag('keeper', '0'));
if (!demo && keeper > 0) setInterval(() => { try { process.kill(keeper, 0); } catch { process.exit(0); } }, 5_000);
