// Running a program and getting what it printed, with a time limit, never through a shell unless asked (runShell).
import { spawn } from 'node:child_process';
import { pathFor } from '../logic/platform.mjs';

// The PATH every program gets: the Mac's usual places first, so git, gh and node are found when the app starts at login.
// On the PC it is null: Windows' own Path is kept as it is (engine/logic/platform.mjs).
export const PATH = pathFor(process.platform, process.env.PATH, process.env.HOME);

// { code, out, err }. code is null when it was stopped for taking too long (timeoutMs) or could not start.
export function run(cmd, args, { cwd, timeoutMs = 60_000, env, logTo } = {}) {
  return new Promise((done) => {
    let out = '';
    let err = '';
    let child;
    try {
      child = spawn(cmd, args, { cwd, env: { ...process.env, ...(PATH ? { PATH } : {}), GIT_TERMINAL_PROMPT: '0', ...env }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    } catch (error) {
      return done({ code: null, out: '', err: String(error.message ?? error) });
    }
    const timer = setTimeout(() => child.kill('SIGTERM'), timeoutMs);
    child.stdout.on('data', (chunk) => { out += chunk; logTo?.write(chunk); });
    child.stderr.on('data', (chunk) => { err += chunk; logTo?.write(chunk); });
    child.on('error', (error) => { clearTimeout(timer); done({ code: null, out, err: err + String(error.message ?? error) }); });
    child.on('close', (code) => { clearTimeout(timer); done({ code, out, err }); });
  });
}

// A command line as written in the app list ("./Setup.command", "bash scripts/package.sh"), run by bash in cwd.
export const runShell = (line, opts) => run('/bin/bash', ['-c', line], opts);

// git in a folder.
export const git = (cwd, args, opts = {}) => run('git', ['-C', cwd, ...args], { timeoutMs: 30_000, ...opts });
