// Builds the phone site for GitHub Pages: ui/ as it is, plus old/, a copy of its code and styles that Safari 12
// (iOS 12, Starky's iPad mini 3) can read. index.html switches to old/ only where today's code cannot be read.
// The copy's code is one plain script, old/app.js (Starky, 2026-12-10: as modules it never started on the iPad).
// Usage: node tools/build-site.mjs <out folder>
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { buildSync } from 'esbuild';
import { transform as transformCss } from 'lightningcss';
import { addFlexGaps, boxKinds, pushedRight, expandInset, oldEntry, oldPathOf, oneMoreStepUp } from '../engine/logic/old-safari.mjs';
import { filledWorker } from '../engine/logic/site-files.mjs';
import { lowerHas } from '../engine/logic/old-has.mjs';

const OLD_SAFARI = 12 << 16; // lightningcss writes versions as major << 16
const out = process.argv[2];
if (!out) { console.error('Usage: node tools/build-site.mjs <out folder>'); process.exit(1); }
rmSync(out, { recursive: true, force: true });
cpSync('ui', out, { recursive: true });

const walk = (dir) => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? walk(join(dir, name)) : [join(dir, name)]));
// Every style sheet through lightningcss first, so a gap set in one sheet on a box made flex in another is still seen.
const sheets = walk('ui').map((file) => ({ path: relative('ui', file), file })).filter(({ path }) => oldPathOf(path) && path.endsWith('.css'))
  .map(({ path, file }) => ({ path, css: transformCss({ filename: path, code: readFileSync(file), targets: { safari: OLD_SAFARI, ios_saf: OLD_SAFARI } }).code.toString() }));
const all = sheets.map((s) => s.css).join('\n');
const kinds = boxKinds(all);
const pushed = pushedRight(all);
const hasRules = []; // each :has() of every sheet, as a class old/app.js puts on the boxes (engine/logic/old-has.mjs)
for (const { path, css } of sheets) {
  const made = oneMoreStepUp(expandInset(addFlexGaps(lowerHas(css, hasRules).css, kinds, pushed)));
  mkdirSync(dirname(join(out, oldPathOf(path))), { recursive: true });
  writeFileSync(join(out, oldPathOf(path)), made);
}
const count = sheets.length;

// All the code, the fixes first, in one plain script: no modules, no import(), nothing for iOS 12 to fetch one by one.
buildSync({
  stdin: { contents: oldEntry(), resolveDir: 'ui', sourcefile: 'old-entry.js' },
  bundle: true, format: 'iife', target: 'safari12', supported: { destructuring: true }, charset: 'utf8',
  define: { 'import.meta.url': '"/old/app.js"' }, // app.js starts only as the copy when the page chose it
  banner: { js: `window.stkrsHas = ${JSON.stringify(hasRules)};` }, // read by the fixes, before the app starts
  outfile: join(out, 'old/app.js'), logLevel: 'error',
});
// Which build this is, so the phone's app can tell an update is live and reload (ui/components/phone-update.js).
const build = process.env.GITHUB_SHA || Date.now();
writeFileSync(join(out, 'version.txt'), `${build}\n`);
writeFileSync(join(out, 'sw.js'), filledWorker(readFileSync('ui/sw.js', 'utf8'), { build, paths: walk(out).map((file) => relative(out, file).replaceAll('\\', '/')) }));
console.log(`Site built in ${out}: ${count} styles (${hasRules.length} :has() made classes) and one script (old/app.js) also written for older Safari in old/.`);
