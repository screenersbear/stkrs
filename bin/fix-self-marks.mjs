#!/usr/bin/env node
// Handoff 18 (Starky, 2026-12-13: "why does this say shoot twice?"): some pages made by "New page for the shoot" were
// saved with "shoot" as their own Next phase too, so their path showed Shoot twice. This takes that one mark off
// (ui/logic/thread.mjs withoutSelfMarks); a phase he picked later for a page of its own is left alone, and so are his
// words. Without --yes it only says what it would do. The engine's next sync beat sends the cleaned notes up.
//   node bin/fix-self-marks.mjs [--notes ~/Documents/STKRS] [--yes]
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { FOLDER, idOfPath, readScrap, writeScrap } from '../ui/logic/scrap-format.mjs';
import { withoutSelfMarks } from '../ui/logic/thread.mjs';

const args = process.argv.slice(2);
const at = args.indexOf('--notes');
const folder = join(at >= 0 ? args[at + 1] : join(homedir(), 'Documents', 'STKRS'), FOLDER);
const files = readdirSync(folder).filter((name) => idOfPath(`${FOLDER}/${name}`))
  .map((name) => ({ name, scrap: readScrap(readFileSync(join(folder, name), 'utf8'), idOfPath(`${FOLDER}/${name}`)) }));
const fixed = withoutSelfMarks(files.map((f) => f.scrap), new Date().toISOString());
for (const s of fixed) console.log(`${args.includes('--yes') ? 'Cleaned' : 'Would clean'}: ${s.title || s.id} (its own "${s.cameAs}" mark)`);
if (!args.includes('--yes')) {
  console.log(`${fixed.length} of ${files.length} notes would be cleaned. Run again with --yes to do it.`);
  process.exit(0);
}
for (const s of fixed) writeFileSync(join(folder, files.find((f) => f.scrap.id === s.id).name), writeScrap(s));
console.log(`Cleaned ${fixed.length} of ${files.length} notes.`);
