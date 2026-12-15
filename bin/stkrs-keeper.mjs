#!/usr/bin/env node
// STKRS' KEEPER ON THE PC (windows/start.ps1 starts it, hidden, at login and whenever STKRS is opened). It:
//   1. stops at once if another keeper already runs (it holds port 4387 while it lives);
//   2. starts the engine on 127.0.0.1:4386 with this PC's own key (key.txt) and writes the window's address to
//      ready.txt, for the STKRS shortcut to open;
//   3. starts the engine again if it stops (5 s, then longer each time it keeps failing);
//   4. every half hour, asks GitHub for a newer STKRS. When there is one, it takes it, then starts afresh (itself
//      included), so a merged change reaches the PC with nothing for him to run.
// Everything stays on this PC: the notes sync through the engine's own git beat, as on the Mac (docs/SYNC.md).
//   node bin/stkrs-keeper.mjs        (STKRS_HOME: another place than AppData\Local\stkrs, for the tests)
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { git } from '../engine/io/run.mjs';
import { followed, keeperFiles, KEEPER_PORT, LOG_MOST, needsUpdate, readyUrl, restartAfterMs, staleLock, UPDATE_EVERY_MS } from '../engine/logic/keeper.mjs';
import { notesFolder } from '../engine/logic/folders.mjs';
import { supportOf } from '../engine/logic/platform.mjs';

const support = process.env.STKRS_HOME || join(supportOf(process.platform, homedir(), process.env.LOCALAPPDATA), 'stkrs');
const files = keeperFiles(support);
const code = dirname(dirname(fileURLToPath(import.meta.url))); // this copy of STKRS (normally files.app)
mkdirSync(support, { recursive: true });

const log = (line) => { try { appendFileSync(files.log, `[keeper] ${new Date().toISOString()} ${line}\n`); } catch { /* a log line is never worth stopping for */ } };
const read = (path) => { try { return readFileSync(path, 'utf8'); } catch { return ''; } };

// 1. One keeper at a time: whoever holds the port is the keeper.
const holder = createServer();
const held = await new Promise((done) => {
  holder.once('error', () => done(false));
  holder.listen(KEEPER_PORT, '127.0.0.1', () => done(true));
});
if (!held) process.exit(0);

// The log starts afresh past 2 MB; the one before is kept beside it.
try { if (statSync(files.log).size > LOG_MOST) renameSync(files.log, files.oldLog); } catch { /* no log yet */ }
log(`keeper started (STKRS in ${code})`);

// This PC's own key for the window and the engine (never leaves the PC; the page sends it with each call).
let key = read(files.key).trim();
if (!/^[a-f0-9]{32,}$/.test(key)) { key = randomBytes(24).toString('hex'); writeFileSync(files.key, key); }

// A lock left by a git that was stopped part way (the PC shut down mid-sync) would stop every sync after it: taken away
// before each start of the engine and every few minutes, once it is old enough to belong to no running git.
const lock = join(notesFolder(homedir(), existsSync), '.git', 'index.lock');
function clearLock() {
  try { if (staleLock(Date.now() - statSync(lock).mtimeMs)) { rmSync(lock); log('took away a git lock left from before'); } } catch { /* none */ }
}
setInterval(clearLock, 3 * 60_000);

// 2 and 3. The engine, kept running.
let engine = null;
let stopping = false;
let fails = 0;
function startEngine() {
  clearLock();
  const began = Date.now();
  engine = spawn(process.execPath, [join(code, 'bin', 'stkrs-engine.mjs'), '--port', '4386', '--token', key, '--keeper', String(process.pid)], { cwd: code, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let rest = '';
  engine.stdout.on('data', (chunk) => {
    const lines = (rest + chunk).split(/\r?\n/);
    rest = lines.pop();
    for (const line of lines) {
      const url = readyUrl(line);
      if (url) { writeFileSync(files.ready, url); log(`engine ready at ${url.split('?')[0]}`); }
    }
  });
  engine.stderr.on('data', (chunk) => { try { appendFileSync(files.log, chunk); } catch { /* as above */ } });
  engine.on('exit', (exitCode) => {
    engine = null;
    rmSync(files.ready, { force: true });
    if (stopping) return;
    fails = Date.now() - began < 60_000 ? fails + 1 : 0;
    const wait = restartAfterMs(fails);
    log(`engine stopped (code ${exitCode}); starting it again in ${Math.round(wait / 1000)} s`);
    setTimeout(startEngine, wait);
  });
}
startEngine();

// 4. A newer STKRS: fetched, then everything starts afresh with it. If the new one doesn't get the engine up within a
// minute, the PC goes back to the one that worked and skips that version (skip.txt), so it never stops syncing.
const startKeeper = () => spawn(process.execPath, [join(code, 'bin', 'stkrs-keeper.mjs')], { cwd: code, detached: true, windowsHide: true, stdio: 'ignore' });
async function cameUp(ms) {
  for (let waited = 0; waited < ms; waited += 1000) {
    if (existsSync(files.ready)) return true;
    await new Promise((done) => setTimeout(done, 1000));
  }
  return false;
}
async function lookForUpdate() {
  const branch = followed(read(files.follow));
  const fetched = await git(code, ['fetch', '-q', '--depth', '1', 'origin', branch], { timeoutMs: 120_000 });
  if (fetched.code !== 0) return log(`no update look this time: ${fetched.err.trim().split('\n').pop() || 'GitHub did not answer'}`);
  const here = (await git(code, ['rev-parse', 'HEAD'])).out.trim();
  const there = (await git(code, ['rev-parse', 'FETCH_HEAD'])).out.trim();
  if (!needsUpdate(here, there, read(files.skip))) return undefined;
  log(`a newer STKRS (${there.slice(0, 7)}): updating`);
  stopping = true;
  if (engine) await new Promise((done) => { engine.once('exit', done); engine.kill(); });
  const reset = await git(code, ['reset', '-q', '--hard', there]);
  if (reset.code !== 0) log(`the update did not apply: ${reset.err.trim()}`);
  await new Promise((done) => holder.close(done));
  const next = startKeeper();
  if (await cameUp(60_000)) { next.unref(); log('the new STKRS is running; this keeper stops'); return process.exit(0); }
  log(`the new STKRS (${there.slice(0, 7)}) didn't start: going back to ${here.slice(0, 7)} and skipping it`);
  try { process.kill(next.pid); } catch { /* already gone */ }
  await new Promise((done) => setTimeout(done, 6_000)); // its port and its engine are let go first
  writeFileSync(files.skip, there);
  await git(code, ['reset', '-q', '--hard', here]);
  startKeeper().unref();
  return process.exit(0);
}
setTimeout(function again() { lookForUpdate().catch((error) => log(`update look: ${error.message}`)).finally(() => setTimeout(again, UPDATE_EVERY_MS)); }, 20_000);
