// What a web address asks the engine's little server for. A broken address gives null, so the server says "Not found"
// instead of stopping.
import { join, normalize, sep } from 'node:path';

// The address of a request (req.url), or null when it isn't one ('//' for example).
export function addressOf(asked) {
  try {
    return new URL(asked, 'http://127.0.0.1');
  } catch {
    return null;
  }
}

// The file an address's path means inside folder, or null when it can't be read ('/%') or leads out of the folder.
export function fileIn(folder, path) {
  let wanted;
  try {
    wanted = decodeURIComponent(path);
  } catch {
    return null;
  }
  const file = join(folder, wanted);
  return file.startsWith(normalize(join(folder, sep))) ? file : null;
}
