// PHONE TO MAC IN SECONDS, WITH NOTHING TO TAP (docs/SYNC.md). The phone writes each scrap straight into his private
// sync repo (rounds-data, its stkrs/scraps folder). Here, every few seconds, the engine asks GitHub for main's latest commit (one tiny request);
// only when it moved does it fetch and merge. Changes made on this computer (by STKRS, by Mother, by him in any editor)
// are committed and pushed on the same beat. Two copies of one scrap changed at once are merged the plain way
// (ui/logic/merge.mjs): each one's own changes are kept, and words that can't be joined come back as a note of their own.
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { clearLock, git as realGit } from './io/git.mjs';
import { changedPaths, commitMessage, conflicted, gonePaths, nextLookMs, remoteHead } from './logic/git-parse.mjs';
import { FOLDER, idOfPath, readScrap, writeScrap } from '../ui/logic/scrap-format.mjs';
import { FILES } from '../ui/logic/attachments.mjs';
import { pathFor } from '../ui/logic/file-names.mjs';
import { mergeCopies } from '../ui/logic/merge.mjs';
import { newId } from '../ui/logic/ids.mjs';

// Only the scrap files themselves and their photos and files (never a half-written .tmp file, which starts with a dot).
const SCRAPS = `:(glob)${FOLDER}/*.md`;
const FILED = `:(glob)${FILES}/[0-9]*`;

// onSynced(): after a beat that pulled or pushed (the app refreshes its status file then).
// place: how commits name this computer, 'the Mac' or 'the PC' (engine/logic/platform.mjs).
export function makeGitSync({ dir, store, log = () => {}, onSynced = () => {}, git = realGit, now = () => new Date(), place = 'the Mac' }) {
  const state = { lastPull: null, lastPush: null, lastLook: null, error: '', quiet: 0, busy: false };
  const who = ['-c', `user.name=STKRS on ${place}`, '-c', 'user.email=stkrs@users.noreply.github.com']; // secret-check: ok (GitHub's no-reply address, no one's own)

  let held = ''; // why this beat's notes did not go, or ''
  async function commitHere() {
    held = '';
    const status = await git(dir, ['status', '--porcelain', '--untracked-files=all', '--', SCRAPS, FILED]);
    const paths = changedPaths(status.out);
    if (!paths.length) return '';
    // One pathspec at a time: git adds nothing at all when one of them matches no file.
    const added = [];
    if (paths.some((p) => p.startsWith(`${FOLDER}/`))) added.push(await git(dir, ['add', '-A', '--', SCRAPS]));
    if (paths.some((p) => p.startsWith(`${FILES}/`))) added.push(await git(dir, ['add', '-A', '--', FILED]));
    const message = commitMessage(paths, place, gonePaths(status.out));
    const done = await git(dir, [...who, 'commit', '-q', '-m', message]);
    if (done.code === 0) return message;
    // git turned it down (a lock left behind, a full disk): said in the window, not passed over (2026-12-24).
    const bad = [...added, done].find((one) => one.code !== 0 && one.err.trim());
    if (bad) { held = `${place[0].toUpperCase()}${place.slice(1)}'s new notes could not be packed to send yet. They are safe here, and it tries again.`; log(`commit: ${bad.err.trim().split('\n')[0]}`); }
    return '';
  }

  // Both sides changed the same files: settle each one, then finish the merge.
  async function settle() {
    const files = conflicted((await git(dir, ['diff', '--name-only', '--diff-filter=U'])).out);
    for (const path of files) {
      const id = idOfPath(path);
      if (!id) { await git(dir, ['checkout', '--theirs', '--', path]); await git(dir, ['add', '--', path]); continue; }
      const ours = readScrap((await git(dir, ['show', `:2:${path}`])).out, id);
      const theirs = readScrap((await git(dir, ['show', `:3:${path}`])).out, id);
      const base = readScrap((await git(dir, ['show', `:1:${path}`])).out, id); // what both started from
      const { keep, extra } = mergeCopies(ours, theirs, () => newId(now()), base?.text || base?.title ? base : null);
      writeFileSync(join(dir, path), writeScrap(keep));
      await git(dir, ['add', '--', path]);
      if (extra) {
        writeFileSync(join(dir, pathFor(extra)), writeScrap(extra));
        await git(dir, ['add', '--', pathFor(extra)]);
      }
    }
    return (await git(dir, [...who, 'commit', '-q', '--no-edit'])).code === 0;
  }

  // One beat. Gives { pulled, pushed }.
  async function tick() {
    if (state.busy) return { pulled: false, pushed: false };
    state.busy = true;
    let pulled = false;
    let pushed = false;
    try {
      if (clearLock(dir)) log('took away a git lock left from before');
      // A join cut off part way (the engine was closed): finished first, so git's marks never go out in a note.
      if ((await git(dir, ['rev-parse', '-q', '--verify', 'MERGE_HEAD'])).code === 0 && !(await settle())) await git(dir, ['merge', '--abort']);
      const committed = await commitHere();
      const head = remoteHead((await git(dir, ['ls-remote', 'origin', 'refs/heads/main'], { timeoutMs: 15_000 })).out);
      const known = (await git(dir, ['rev-parse', '--verify', '-q', 'origin/main'])).out.trim();
      if (head && head !== known) await git(dir, ['fetch', '-q', 'origin', 'main'], { timeoutMs: 60_000 });
      const counts = head ? (await git(dir, ['rev-list', '--left-right', '--count', 'HEAD...origin/main'])).out.trim().split(/\s+/).map(Number) : [1, 0];
      const [ahead = 0, behind = 0] = counts;
      if (behind > 0) {
        const merged = await git(dir, [...who, '-c', 'merge.renames=false', 'merge', '-q', '--no-edit', 'origin/main']);
        if (merged.code !== 0 && !(await settle())) throw new Error('Could not join the phone\'s changes. Nothing was lost; it tries again.');
        pulled = true;
        state.lastPull = now().toISOString();
        log(`pulled ${behind} change${behind === 1 ? '' : 's'} from GitHub`);
      }
      if (committed || ahead > 0 || (behind > 0 && ahead > 0)) {
        const sent = await git(dir, ['push', '-q', 'origin', 'HEAD:main'], { timeoutMs: 60_000 });
        if (sent.code !== 0) throw new Error(`GitHub did not take ${place}'s changes yet. They wait here and go next time.`);
        pushed = true;
        state.lastPush = now().toISOString();
        log(`pushed: ${committed || `${place}'s waiting changes`}`);
      }
      state.error = held;
    } catch (error) {
      state.error = String(error?.message ?? error);
      log(`sync: ${state.error}`);
    } finally {
      state.busy = false;
      state.lastLook = now().toISOString();
    }
    if (pulled) store.rescan();
    state.quiet = pulled || pushed ? 0 : state.quiet + 1;
    if (pulled || pushed) { try { onSynced(); } catch (error) { log(`after sync: ${error.message}`); } }
    return { pulled, pushed };
  }

  // Keeps going by itself. poke(): look again soon (a save on this computer, or the window coming to the front).
  let timer = null;
  const loop = () => {
    clearTimeout(timer);
    timer = setTimeout(async () => { await tick(); loop(); }, nextLookMs(state.quiet));
  };
  return {
    tick, loop,
    poke() { state.quiet = 0; clearTimeout(timer); timer = setTimeout(async () => { await tick(); loop(); }, 800); },
    state: () => ({ lastPull: state.lastPull, lastPush: state.lastPush, lastLook: state.lastLook, error: state.error }),
    stop: () => clearTimeout(timer),
  };
}
