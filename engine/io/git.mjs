// git in the notes folder (a copy of his private sync repo, rounds-data). git signs in through gh, which Setup set up
// with `gh auth setup-git`, so nothing here holds a password or a key.
import { rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { staleLock } from '../logic/keeper.mjs';
import { run } from './run.mjs';

export const git = (dir, args, opts = {}) => run('git', ['-C', dir, ...args], { timeoutMs: 30_000, ...opts });

// A lock left by a git that was stopped part way would stop every sync after it. One old enough to belong to no running
// git is taken away. True when there was one.
export function clearLock(dir, now = Date.now()) {
  const lock = join(dir, '.git', 'index.lock');
  try {
    if (!staleLock(now - statSync(lock).mtimeMs)) return false;
    rmSync(lock);
    return true;
  } catch { return false; } // none there
}

// Is this folder a git clone with a remote called origin?
export async function isClone(dir) {
  const got = await git(dir, ['remote', 'get-url', 'origin']);
  return got.code === 0 && got.out.trim() !== '';
}
