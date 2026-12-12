// A SHARED PDF OR CARD ON THIS MAC (ui/components/share.js): kept in Downloads under a name not yet taken, then opened
// (Preview shows it, with the Mac's own Share button at the top). Only names the engine checked (isShareName) get here.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { run } from './run.mjs';
import { freeName } from '../logic/free-name.mjs';

// openIt(path) -> true when opened; the tests hand in a stand-in, so no test ever opens a window.
const openOnMac = async (path) => (await run('open', [path])).code === 0;

export function makeShareOut(dir = join(homedir(), 'Downloads'), openIt = openOnMac) {
  return async (name, bytes) => {
    try {
      mkdirSync(dir, { recursive: true });
      const path = join(dir, freeName(name, (n) => existsSync(join(dir, n))));
      writeFileSync(path, bytes);
      return await openIt(path);
    } catch { return false; }
  };
}
