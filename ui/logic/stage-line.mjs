// A PROJECT'S STAGES AS ONE HEADER LINE (handoff item 9C), kept in the project's own file:
//   stages: Idea 2026-12-06T09:00:00.000Z; Shoot 2026-12-08T10:00:00.000Z
// each a name, then the moment it started, oldest first. No imports, so scrap-format.mjs can read and write it.

export const MOST_STAGES = 30;
export const MOST_STAGE_NAME = 40;

// A stage's name: one line, no ";" (it parts the stages in the file), at most 40 letters.
export const tidyStageName = (name) => String(name ?? '').replace(/[;\s]+/g, ' ').trim().slice(0, MOST_STAGE_NAME);
const timeOr = (value) => { const t = Date.parse(value); return Number.isNaN(t) ? null : new Date(t).toISOString(); };

// The stages, tidy: each with a name and a real start, oldest first, no two starting at the same moment.
export function tidyStages(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const s of list) {
    const name = tidyStageName(s?.name);
    const start = timeOr(s?.start);
    if (!name || !start || seen.has(start)) continue;
    seen.add(start);
    out.push({ name, start });
  }
  return out.sort((a, b) => a.start.localeCompare(b.start)).slice(-MOST_STAGES);
}

// The header line's value, and back. A part that does not read is left out.
export const stagesLine = (stages) => tidyStages(stages).map((s) => `${s.name} ${s.start}`).join('; ');
export function stagesFrom(line) {
  if (!line) return [];
  return tidyStages(String(line).split(';').map((part) => {
    const m = /(.*\S)\s+(\d{4}-\d{2}-\d{2}T[\d:.]+Z)$/.exec(part.trim());
    return m ? { name: m[1], start: m[2] } : null;
  }));
}
