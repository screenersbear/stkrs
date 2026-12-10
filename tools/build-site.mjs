// Builds the phone site for GitHub Pages: ui/ as it is, plus old/, a copy of its code and styles that Safari 12
// (iOS 12, Starky's iPad mini 3) can read. index.html switches to old/ only where today's code cannot be read.
// The copy's code is one plain script, old/app.js (Starky, 2026-12-10: as modules it never started on the iPad).
// Usage: node tools/build-site.mjs <out folder>
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { buildSync } from 'esbuild';
import { transform as transformCss } from 'lightningcss';
import { addFlexGaps, expandInset, oldEntry, oldPathOf, oneMoreStepUp } from '../engine/logic/old-safari.mjs';

const OLD_SAFARI = 12 << 16; // lightningcss writes versions as major << 16
const out = process.argv[2];
if (!out) { console.error('Usage: node tools/build-site.mjs <out folder>'); process.exit(1); }
rmSync(out, { recursive: true, force: true });
cpSync('ui', out, { recursive: true });

const walk = (dir) => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? walk(join(dir, name)) : [join(dir, name)]));
let count = 0;
for (const file of walk('ui')) {
  const path = relative('ui', file);
  const to = oldPathOf(path);
  if (!to || !path.endsWith('.css')) continue;
  const text = readFileSync(file, 'utf8');
  const made = oneMoreStepUp(expandInset(addFlexGaps(transformCss({ filename: path, code: Buffer.from(text), targets: { safari: OLD_SAFARI, ios_saf: OLD_SAFARI } }).code.toString())));
  mkdirSync(dirname(join(out, to)), { recursive: true });
  writeFileSync(join(out, to), made);
  count += 1;
}

// All the code, the fixes first, in one plain script: no modules, no import(), nothing for iOS 12 to fetch one by one.
buildSync({
  stdin: { contents: oldEntry(), resolveDir: 'ui', sourcefile: 'old-entry.js' },
  bundle: true, format: 'iife', target: 'safari12', supported: { destructuring: true }, charset: 'utf8',
  define: { 'import.meta.url': '"/old/app.js"' }, // app.js starts only as the copy when the page chose it
  outfile: join(out, 'old/app.js'), logLevel: 'error',
});
console.log(`Site built in ${out}: ${count} styles and one script (old/app.js) also written for older Safari in old/.`);
