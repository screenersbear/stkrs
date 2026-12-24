// THE BIN (2026-12-24: a delete was final, though the button says Bin). A note, page or project he deletes leaves the
// wall at once and waits here 30 days, in its own file with the day it went (`binned:`), so any device can put it back.
// Then it goes for good. Until then every delete also has Undo. Pure; ui/data/notes.js keeps it, ui/pages/bin.js shows it.
import { entriesOf } from './page-log.mjs';
import { newId } from './ids.mjs';
import { nameOf } from './projects.mjs';

export const BIN_DAYS = 30;
const DAY = 86_400_000;

export const binned = (scrap, now) => ({ ...scrap, binned: now, changed: now });
export const unbinned = (scrap, now) => ({ ...scrap, binned: '', changed: now });

// Every scrap in two: { live: the ones in use, bin: the ones thrown away, newest first }.
export function sortBin(scraps) {
  const live = [];
  const bin = [];
  for (const s of scraps ?? []) (s.binned ? bin : live).push(s);
  return { live, bin: bin.sort((a, b) => b.binned.localeCompare(a.binned)) };
}

// Whole days a thrown-away note has left (1: it goes within a day; 0 or less: its time is up).
export const daysLeft = (scrap, now) => Math.ceil((Date.parse(scrap.binned) + BIN_DAYS * DAY - now) / DAY);
export const timeUp = (bin, now) => (bin ?? []).filter((s) => daysLeft(s, now) <= 0);

// Undo after a delete, which may also have moved what it kept. was: the scrap before; wrote: the scrap as that left it
// (null: it was thrown away); now: the scrap as it is (null: gone for good). Untouched since: exactly as it was. Written
// in since: only its place goes back (its project and stage), and his new words stay.
export function putBack(was, wrote, now, at) {
  if (!now || (wrote && now.changed === wrote.changed) || now.binned) return { ...was, binned: '', changed: at };
  return { ...now, project: was.project, stage: was.stage, changed: at };
}

// The updates he wrote on a project itself, as a page of their own, for a project deleted while what is in it is kept:
// they are his words too. to: where that page goes (a project's id, or ''). null when there are none.
export const ownUpdates = (project) => entriesOf(project?.text).filter((e) => !e.app);
export function updatesPage(project, to, { date, random = Math.random, from = 'mac' }) {
  if (!ownUpdates(project).length) return null;
  const at = date.toISOString();
  return { id: newId(date, random), made: at, changed: at, kind: 'page', title: `${nameOf(project)}: updates`.slice(0, 120), shelf: project.shelf || 'Ideas', sortedBy: 'you',
    pinned: false, movedOn: '', archived: '', became: [], becameNote: '', from, project: to, text: project.text };
}
