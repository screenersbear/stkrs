#!/usr/bin/env node
// Checks the notes folder opens as a plain markdown vault, and says only counts (never a note's words):
// how many files, how many start with front matter, how many have a header value YAML would misread, how many are
// still named by their id alone, and any checkbox not written as "- [ ]" / "- [x]".
//   node tools/check-vault.mjs [--notes ~/Documents/STKRS]
import { readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { FOLDER, idOfPath, unquoted, yamlValue } from '../ui/logic/scrap-format.mjs';

const args = process.argv.slice(2);
const at = args.indexOf('--notes');
const folder = join(at >= 0 ? args[at + 1] : join(homedir(), 'Documents', 'STKRS'), FOLDER);
const AS_IS = new Set(['id', 'made', 'changed', 'kind', 'sorted_by', 'pinned', 'moved_on', 'from', 'place']);
const count = { files: 0, front: 0, misread: 0, idNames: 0, oddBoxes: 0, others: 0 };
for (const name of readdirSync(folder)) {
  if (!name.endsWith('.md')) { count.others += 1; continue; }
  if (!idOfPath(`${FOLDER}/${name}`)) { count.others += 1; continue; }
  count.files += 1;
  if (/^[0-9]{8}-[0-9]{6}-[a-z0-9]{4}\.md$/.test(name)) count.idNames += 1;
  const text = readFileSync(join(folder, name), 'utf8');
  const m = /^---\n([\s\S]*?)\n---\n/.exec(text.replace(/\r\n?/g, '\n'));
  if (!m) continue;
  count.front += 1;
  const bad = m[1].split('\n').some((line) => {
    const i = line.indexOf(':');
    if (i <= 0) return true;
    const key = line.slice(0, i).trim();
    const raw = line.slice(i + 1).trim();
    return !AS_IS.has(key) && raw !== '' && yamlValue(unquoted(raw)) !== raw;
  });
  if (bad) count.misread += 1;
  if (/^\s*[-*]\s*\[(?![ xX]\])/m.test(text.slice(m[0].length))) count.oddBoxes += 1;
}
console.log(JSON.stringify(count));
