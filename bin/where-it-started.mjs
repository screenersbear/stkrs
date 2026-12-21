#!/usr/bin/env node
// Handoff 26 (Starky, 2026-12-21): a project made from a note now leaves the note where it was and says "Where it
// started". This turns the projects item 22 made the same way: each note goes back where it came from (its old project
// and stage, or the main wall), the row "<name> · now its own project" goes, and both get their links
// (ui/logic/started-fix.mjs untangle). Nothing else in those projects changes. Without --yes it only says what it
// would do. The engine's next sync beat sends the change up.
//   node bin/where-it-started.mjs [--notes ~/Documents/STKRS] [--yes]
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { FOLDER, idOfPath, readScrap, writeScrap } from '../ui/logic/scrap-format.mjs';
import { untangle } from '../ui/logic/started-fix.mjs';

const args = process.argv.slice(2);
const at = args.indexOf('--notes');
const folder = join(at >= 0 ? args[at + 1] : join(homedir(), 'Documents', 'STKRS'), FOLDER);
const files = readdirSync(folder).filter((name) => idOfPath(`${FOLDER}/${name}`))
  .map((name) => ({ name, scrap: readScrap(readFileSync(join(folder, name), 'utf8'), idOfPath(`${FOLDER}/${name}`)) }));
const all = files.map((f) => f.scrap);
const { save, remove, moved } = untangle(all, new Date().toISOString());
const yes = args.includes('--yes');
const where = (id) => (id ? `into ${all.find((s) => s.id === id)?.title || id}` : 'onto the main wall');
for (let i = 0; i < save.length; i += 2) console.log(`${yes ? 'Put back' : 'Would put back'}: ${save[i + 1].startedName} ${where(save[i].project)} (project ${save[i + 1].title})`);
for (const id of remove) console.log(`${yes ? 'Took away' : 'Would take away'} the row: ${all.find((s) => s.id === id).title}`);
if (!yes) {
  console.log(`${moved} of ${all.filter((s) => s.kind === 'project').length} projects would change. Run again with --yes to do it.`);
  process.exit(0);
}
for (const s of save) writeFileSync(join(folder, files.find((f) => f.scrap.id === s.id).name), writeScrap(s));
for (const id of remove) rmSync(join(folder, files.find((f) => f.scrap.id === id).name), { force: true });
console.log(`Changed ${moved} projects.`);
