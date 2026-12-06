#!/usr/bin/env node
// Gives the older notes (files named "<id>.md") names he can read: their first words, then the id. Only when he said
// yes (Starky's decision), and only with --yes; without it, it only says what it would do. Words inside the notes are
// never changed. The engine's next sync beat sends the new names up; the phone learns them from GitHub's list.
//   node bin/name-files.mjs [--notes ~/Documents/STKRS] [--yes]
import { readdirSync, readFileSync, renameSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { FOLDER, idOfPath, readScrap } from '../ui/logic/scrap-format.mjs';
import { renamesFor } from '../ui/logic/file-names.mjs';

const args = process.argv.slice(2);
const at = args.indexOf('--notes');
const folder = join(at >= 0 ? args[at + 1] : join(homedir(), 'Documents', 'STKRS'), FOLDER);
const files = readdirSync(folder).filter((name) => idOfPath(`${FOLDER}/${name}`))
  .map((name) => ({ name, scrap: readScrap(readFileSync(join(folder, name), 'utf8'), idOfPath(`${FOLDER}/${name}`)) }));
const plan = renamesFor(files);
if (!args.includes('--yes')) {
  console.log(`${plan.length} of ${files.length} files would get readable names. Run again with --yes to do it.`);
  process.exit(0);
}
for (const { from, to } of plan) renameSync(join(folder, from), join(folder, to));
console.log(`Renamed ${plan.length} of ${files.length} files.`);
