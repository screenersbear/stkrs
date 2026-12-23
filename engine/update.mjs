// LOOKS FOR A NEWER STKRS (the Mac app only; the PC has its keeper). Every five minutes it asks GitHub for main. When
// the app changed, it keeps that version ready until the page says STKRS is not in use (ui/logic/quiet.mjs), and then
// bin/stkrs-updater.mjs puts it in. It stays ready, however long the wait, so a merged change is never passed over.
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { git as realGit, run } from './io/run.mjs';
import { needsUpdate } from './logic/keeper.mjs';
import { changesApp, LOOK_EVERY_MS, mayGoAlone, REPO_URL, skipped, updateFiles, updateWords, waitNote } from './logic/update.mjs';

const read = (path) => { try { return readFileSync(path, 'utf8').trim(); } catch { return ''; } };
const ageOf = (path, now) => { try { return now - statSync(path).mtimeMs; } catch { return Infinity; } };

// put(sha): starts the updater on that version. url: where the code is (a folder, in the tests).
export function makeUpdater({ support, put, url = REPO_URL, git = realGit, log = () => {}, now = () => Date.now() }) {
  const files = updateFiles(support);
  const state = { ready: '', skip: '', half: false, why: '', heardAt: now(), wentAt: 0, readyAt: 0, notedAt: 0 };
  const going = () => state.wentAt > 0 && now() - state.wentAt < 15 * 60_000; // the app restarts long before this

  async function look() {
    if (going()) return;
    const here = read(files.version);
    if (!here) return; // not put in place by Setup yet
    if (!existsSync(files.source)) {
      const made = await run('git', ['clone', '-q', '--depth', '1', '--branch', 'main', url, files.source], { timeoutMs: 180_000 });
      if (made.code !== 0) return log(`update: no copy of the code yet: ${made.err.trim().split('\n').pop()}`);
    }
    const got = await git(files.source, ['fetch', '-q', '--depth', '1', 'origin', 'main'], { timeoutMs: 120_000 });
    if (got.code !== 0) return log(`update: no look this time: ${got.err.trim().split('\n').pop()}`);
    const there = (await git(files.source, ['rev-parse', 'FETCH_HEAD'])).out.trim();
    const skip = skipped(read(files.skip), ageOf(files.skip, now()));
    state.skip = skip && skip === there ? skip : '';
    if (!needsUpdate(here, there, skip)) { state.ready = ''; return; }
    // Only notes or tests changed since the version here: nothing to install, so the app is left running.
    if ((await git(files.source, ['rev-parse', 'HEAD'])).out.trim() === here) {
      const names = await git(files.source, ['diff', '--name-only', here, there]);
      if (names.code === 0 && !changesApp(names.out)) {
        await git(files.source, ['reset', '-q', '--hard', there]);
        writeFileSync(files.version, `${there}\n`);
        state.ready = '';
        return;
      }
    }
    if (state.ready !== there) { log(`update: ${there.slice(0, 7)} is ready (here: ${here.slice(0, 7)})`); state.readyAt = now(); state.notedAt = now(); }
    state.ready = there;
  }

  function go() {
    if (!state.ready || going()) return false;
    state.wentAt = now();
    log(`update: putting ${state.ready.slice(0, 7)} in`);
    put(state.ready);
    return true;
  }

  return {
    look, go,
    // The page spoke (it does every two seconds). half: something in it is half written. Gives the version ready, or ''.
    heard(half = false, why = '') { state.heardAt = now(); state.half = half; state.why = String(why ?? '').slice(0, 80); return going() ? '' : state.ready; },
    words: () => updateWords(state),
    alone() {
      const silentMs = now() - state.heardAt;
      const note = waitNote({ ready: state.ready, waitedMs: now() - state.readyAt, sinceNoteMs: now() - state.notedAt, silentMs, half: state.half, why: state.why });
      if (note) { log(note); state.notedAt = now(); }
      return mayGoAlone({ ready: state.ready, silentMs, half: state.half }) && go();
    },
    loop() {
      const again = () => look().catch((error) => log(`update: ${error.message}`)).finally(() => setTimeout(again, LOOK_EVERY_MS));
      setTimeout(again, 5_000); // soon after STKRS opens, so a newer version can go in before he starts
      setInterval(() => this.alone(), 60_000);
    },
  };
}
