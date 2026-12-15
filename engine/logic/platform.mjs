// THE FEW THINGS THAT DIFFER BETWEEN THE MAC AND THE PC (Starky, 2026-12-15: "I want this app on my PC as well and
// make sure that all of them sync up the PC, the Mac, and the phone"). The engine is the same plain Node on both;
// only these answers change. Pure: the platform, the home folder and the environment are handed in.
import { join } from 'node:path';

const MAC_PATHS = ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin'];

const isPc = (platform) => platform === 'win32';

// Which computer this is, as the page and the note files say it: 'pc' on Windows, 'mac' everywhere else.
export const machineOf = (platform) => (isPc(platform) ? 'pc' : 'mac');

// How a commit and a sync message name this computer: "From the PC: 2 scraps".
export const placeOf = (platform) => (isPc(platform) ? 'the PC' : 'the Mac');

// The PATH a program started by the engine gets. On the Mac: the usual places first, so git, gh and node are found
// when the app starts at login. On the PC: null, meaning "leave Windows' own Path alone" (Windows spells it Path,
// and a second PATH beside it would hide it).
export function pathFor(platform, envPath, home) {
  if (isPc(platform)) return null;
  const mine = [...MAC_PATHS.slice(0, 2), `${String(home ?? '')}/.local/node/bin`, ...MAC_PATHS.slice(2)];
  return [...new Set([...mine, ...String(envPath ?? '').split(':').filter(Boolean)])].join(':');
}

// Where apps keep their own files: ~/Library/Application Support on the Mac, AppData\Local on the PC (where Mother
// for Windows keeps her connected folder too).
export function supportOf(platform, home, localAppData) {
  if (!isPc(platform)) return join(String(home ?? ''), 'Library', 'Application Support');
  return localAppData ? String(localAppData) : join(String(home ?? ''), 'AppData', 'Local');
}

// How to open a web page, a folder or a file with this computer's own app. File Explorer often ends with code 1
// even when it opened the thing, so on the PC any finish counts (anyCode).
export function openerOf(platform, target) {
  return isPc(platform)
    ? { cmd: 'explorer.exe', args: [String(target ?? '')], anyCode: true }
    : { cmd: 'open', args: [String(target ?? '')], anyCode: false };
}

// Did that opener work? code null means it never started or was stopped for taking too long.
export const opened = (how, code) => code !== null && code !== undefined && (how?.anyCode === true || code === 0);
