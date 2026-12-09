// Builds the phone site for GitHub Pages: ui/ as it is, plus old/, a copy of its code and styles that Safari 12
// (iOS 12, Starky's iPad mini 3) can read. index.html switches to old/ only where today's code cannot be read.
// Usage: node tools/build-site.mjs <out folder>
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { transformSync } from 'esbuild';
import { transform as transformCss } from 'lightningcss';
import { addFlexGaps, expandInset, oldPathOf, oneMoreStepUp, withFixesFirst } from '../engine/logic/old-safari.mjs';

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
  if (!to || path === 'sw.js') continue;
  const text = readFileSync(file, 'utf8');
  let made;
  if (path.endsWith('.css')) {
    made = oneMoreStepUp(expandInset(addFlexGaps(transformCss({ filename: path, code: Buffer.from(text), targets: { safari: OLD_SAFARI, ios_saf: OLD_SAFARI } }).code.toString())));
  } else {
    made = transformSync(text, { loader: 'js', format: 'esm', target: 'safari12', supported: { destructuring: true }, charset: 'utf8' }).code;
    if (path === 'app.js') made = withFixesFirst(made);
  }
  mkdirSync(dirname(join(out, to)), { recursive: true });
  writeFileSync(join(out, to), made);
  count += 1;
}
cpSync('tools/old-safari-fixes.js', join(out, 'old/old-safari-fixes.js'));
console.log(`Site built in ${out}: ${count} files also written for older Safari in old/.`);
