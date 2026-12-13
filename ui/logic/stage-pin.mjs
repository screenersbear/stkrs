// A NOTE PINNED TO A STAGE (handoff item 13, Starky, 2026-12-12: "i was thinking of moving that page for the shoot to
// the creation stage"). Stages go by date (9C); a pin puts one note or page in a stage whatever its date, and its updates
// go with it (they keep their own dates and times). In the note's file: `stage: Creation 2026-12-13T03:00:00.000Z`, the
// stage's name and the moment it started. The moment is what matches, so a renamed stage keeps its notes. Pure.
import { tidyStages } from './stage-line.mjs';

// The stage a note is pinned to, as an index into stages, or -1 (not pinned, or that stage is gone).
export function pinnedAt(note, stages) {
  if (!note?.stage) return -1;
  return tidyStages(stages).findIndex((s) => s.start === note.stage.start);
}

// The stage a thing of the project (from stages.mjs thingsOf) sits in: its note's pin, else byDate (the stage its date
// falls in). notes: id to note.
export function stageOfThing(thing, byDate, stages, notes) {
  const pinned = pinnedAt(notes.get(thing.id), stages);
  return pinned >= 0 ? pinned : byDate;
}

// Pinned to stage i of the project (a stage as in its file), or back to its date with no stage.
export function pinTo(note, stage, now) {
  const tidy = stage ? tidyStages([stage])[0] ?? null : null;
  if ((note.stage?.start ?? '') === (tidy?.start ?? '') && (note.stage?.name ?? '') === (tidy?.name ?? '')) return note;
  return { ...note, stage: tidy, changed: now };
}

// After the project's stages changed (renamed, removed): every note pinned to it, fixed. removed: the index taken out,
// or -1. A note pinned to the stage taken out, or whose stage is gone, goes back to its date. Gives only the notes that
// change.
export function fixPins(scraps, projectId, before, after, now, removed = -1) {
  const old = tidyStages(before);
  const next = tidyStages(after);
  const pinned = (scraps ?? []).filter((n) => n.project === projectId && n.stage);
  return pinned.map((n) => {
    const at = pinnedAt(n, old);
    const to = at < 0 || at === removed ? -1 : at - (removed >= 0 && at > removed ? 1 : 0);
    return pinTo(n, next[to] ?? null, now);
  }).filter((n, i) => n !== pinned[i]);
}
