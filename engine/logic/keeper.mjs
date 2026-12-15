// THE PC'S KEEPER, its plain rules (bin/stkrs-keeper.mjs does the work). On the PC nothing like the Mac app's menu bar
// keeps the engine running, so the keeper does: it starts the engine at login, starts it again if it stops, and
// fetches a newer STKRS from GitHub by itself, so every merged change reaches the PC with nothing for him to run.
// Pure: no files, no programs, no clock.
import { join } from 'node:path';

export const KEEPER_PORT = 4387; // held while a keeper runs, so a second one (login and a click at once) stops at once
export const UPDATE_EVERY_MS = 30 * 60_000; // a look at GitHub for a newer STKRS every half hour
export const LOG_MOST = 2_000_000; // the engine's log is started afresh past 2 MB (the old one is kept beside it)

// Where the keeper keeps its few files, all in AppData\Local\stkrs (support: that folder).
export function keeperFiles(support) {
  const at = (name) => join(String(support ?? ''), name);
  return { app: at('app'), key: at('key.txt'), ready: at('ready.txt'), log: at('engine.log'), oldLog: at('engine.old.log'), follow: at('follow.txt'), skip: at('skip.txt') };
}

// The engine's READY line -> the window's address on this PC only, or null for any other line.
export function readyUrl(line) {
  const m = /^READY (http:\/\/127\.0\.0\.1:\d{1,5}\/(?:\?k=[a-f0-9]+)?)\s*$/.exec(String(line ?? ''));
  return m ? m[1] : null;
}

// Is GitHub's copy (there) newer than the one here? Only two real commit ids that differ count, and never the one
// version that once didn't start on this PC (skip, from skip.txt): the PC stays on the one that works until a newer one.
const isSha = (s) => /^[0-9a-f]{40}$/.test(String(s ?? '').trim());
export const needsUpdate = (here, there, skip = '') => isSha(here) && isSha(there) && String(here).trim() !== String(there).trim()
  && String(there).trim() !== String(skip ?? '').trim();

// How long to wait before starting the engine again after it stopped: 5 s, then 10, 20, 40, up to 5 minutes, so a
// broken start never spins. fails: stops in a row that came sooner than a minute after their start.
export function restartAfterMs(fails) {
  const n = Math.max(0, Math.floor(Number(fails) || 0));
  return Math.min(300_000, 5_000 * 2 ** Math.min(n, 6));
}

// The branch the PC follows (follow.txt, set by the install line): a plain branch name, or main.
export function followed(text) {
  const name = String(text ?? '').trim();
  return /^[A-Za-z0-9][A-Za-z0-9._/-]{0,99}$/.test(name) && !name.includes('..') ? name : 'main';
}

// git leaves .git/index.lock behind when it is stopped part way (the PC was shut down mid-sync). One older than two
// minutes belongs to no running git, so the keeper takes it away before the engine starts. ageMs: how old it is.
export const staleLock = (ageMs) => Number(ageMs) > 120_000;
