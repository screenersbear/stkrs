#!/usr/bin/env node
// PUTS A NEWER STKRS IN PLACE ON THE MAC. The engine starts it, apart from the app, once STKRS is not in use
// (engine/update.mjs); it outlives the app, which Setup restarts. If the new version does not come up, the one before
// goes back in and the new one is left alone for a day. Everything it does is in logs/update.log.
//   node stkrs-updater.mjs <commit>      (STKRS_HOME: another place than Application Support/stkrs, for the tests)
import { appendFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { git, run } from '../engine/io/run.mjs';
import { supportOf } from '../engine/logic/platform.mjs';
import { updateFiles } from '../engine/logic/update.mjs';

const files = updateFiles(process.env.STKRS_HOME || join(supportOf(process.platform, homedir()), 'stkrs'));
const waitMs = Number(process.env.STKRS_WAIT_MS) || 180_000; // how long the new version gets to come up (a busy Mac is slow)
const read = (path) => { try { return readFileSync(path, 'utf8').trim(); } catch { return ''; } };
mkdirSync(dirname(files.log), { recursive: true });
const log = (line) => appendFileSync(files.log, `${new Date().toISOString()} ${line}\n`);

const next = process.argv[2] ?? '';
if (!/^[0-9a-f]{40}$/.test(next)) { log(`not a version: ${next}`); process.exit(1); }
// One at a time: a second would take the half-installed version for the one before (the Mac can sleep mid-update).
const alive = (pid) => { try { return pid > 0 && (process.kill(pid, 0), true); } catch (error) { return error.code === 'EPERM'; } };
if (alive(Number(read(files.lock)))) { log(`another update is still at work: ${next.slice(0, 7)} waits`); process.exit(0); }
writeFileSync(files.lock, `${process.pid}\n`);
process.on('exit', () => rmSync(files.lock, { force: true }));
const before = read(files.version);

// The engine of that version answered (it writes running.txt each time it starts).
async function cameUp(sha) {
  for (let waited = 0; waited < waitMs; waited += 500) {
    if (read(files.running) === sha) return true;
    await new Promise((done) => setTimeout(done, 500));
  }
  return false;
}
async function install(sha) {
  let at = await git(files.source, ['reset', '-q', '--hard', sha]);
  if (at.code !== 0) { // the one before may not be in this small copy any more
    await git(files.source, ['fetch', '-q', '--depth', '1', 'origin', sha], { timeoutMs: 120_000 });
    at = await git(files.source, ['reset', '-q', '--hard', sha]);
  }
  if (at.code !== 0) { log(`${sha.slice(0, 7)} could not be read: ${at.err.trim()}`); return false; }
  const done = await run('/bin/bash', ['Setup.command'], { cwd: files.source, timeoutMs: 15 * 60_000, env: { STKRS_UPDATE: '1' } });
  log(`Setup ended with ${done.code} for ${sha.slice(0, 7)}\n${done.out.trim()}\n${done.err.trim()}`.trim());
  return done.code === 0 && (await cameUp(sha));
}

log(`updating from ${before.slice(0, 7)} to ${next.slice(0, 7)}`);
if (await install(next)) { log(`${next.slice(0, 7)} is running`); process.exit(0); }
writeFileSync(files.skip, `${next}\n`);
// Setup builds before it changes anything, so a version that does not build leaves the old one running as it was.
if (read(files.version) === before) { log('nothing was changed: the one before is still in place'); process.exit(1); }
log(`${next.slice(0, 7)} did not come up: putting ${before.slice(0, 7)} back`);
log((await install(before)) ? `${before.slice(0, 7)} is running again` : `${before.slice(0, 7)} did not come up either`);
process.exit(1);
