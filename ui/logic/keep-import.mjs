// BRINGING HIS GOOGLE KEEP NOTES IN (the handoff: it must replace Keep, not sit beside it). Google Takeout gives one
// .json file per Keep note. Each becomes a scrap: its title and words (a checklist becomes markdown checkboxes), pinned
// stays pinned, archived ones come in already moved on, notes in Keep's bin are left out. His Keep labels are kept as
// #words at the end, so the rules can use them and nothing is lost.
import { isId } from './scrap-format.mjs';
import { kindOf } from './words.mjs';
import { sorted } from './sort.mjs';

const usec = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? new Date(Math.floor(n / 1000)) : null;
};
const tag = (name) => `#${String(name).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

// The words of one Keep note as markdown.
export function keepWords(note) {
  const parts = [];
  if (typeof note.title === 'string' && note.title.trim()) parts.push(note.title.trim());
  if (Array.isArray(note.listContent) && note.listContent.length) {
    parts.push(note.listContent.filter((i) => i && typeof i.text === 'string').map((i) => `- [${i.isChecked ? 'x' : ' '}] ${i.text.replace(/\n/g, ' ').trim()}`).join('\n'));
  } else if (typeof note.textContent === 'string' && note.textContent.trim()) {
    parts.push(note.textContent.replace(/\r\n?/g, '\n').trim());
  }
  for (const link of Array.isArray(note.annotations) ? note.annotations : []) {
    if (link && /^https?:\/\//.test(link.url ?? '')) parts.push(`${link.title ? `${String(link.title).trim()}: ` : ''}${link.url}`);
  }
  const labels = (Array.isArray(note.labels) ? note.labels : []).map((l) => l?.name).filter((n) => typeof n === 'string' && n.trim());
  if (labels.length) parts.push(labels.map(tag).join(' '));
  return parts.join('\n\n');
}

// One scrap from one Keep note (its parsed JSON), or null when it is empty, in the bin or not a Keep note.
// makeId(date): a fresh id for the time the note was made.
export function fromKeep(note, makeId) {
  if (!note || typeof note !== 'object' || note.isTrashed === true) return null;
  const text = keepWords(note);
  if (!text.trim()) return null;
  const made = usec(note.createdTimestampUsec) ?? usec(note.userEditedTimestampUsec) ?? new Date(0);
  const changed = usec(note.userEditedTimestampUsec) ?? made;
  const id = makeId(made);
  if (!isId(id)) return null;
  return sorted({ id, made: made.toISOString(), changed: changed.toISOString(), kind: kindOf(text), shelf: '', sortedBy: 'app',
    pinned: note.isPinned === true && note.isArchived !== true, movedOn: note.isArchived === true ? changed.toISOString() : '',
    became: [], becameNote: '', from: 'keep', text });
}

// Many Keep files at once: [{ name, text }] -> { scraps, skipped }. Files that are not Keep notes (Takeout's .html
// copies, pictures) are skipped without a fuss.
export function fromKeepFiles(files, makeId) {
  const scraps = [];
  let skipped = 0;
  for (const file of files ?? []) {
    let note = null;
    try { note = /\.json$/i.test(file?.name ?? '') ? JSON.parse(file.text) : null; } catch { note = null; }
    const scrap = note ? fromKeep(note, makeId) : null;
    if (scrap) scraps.push(scrap); else skipped += 1;
  }
  return { scraps, skipped };
}

// The scraps in batches small enough for one request each (the engine refuses a body past 6 MB): at most `most`
// scraps and about `bytes` letters of words per batch. A single huge note still goes, in a batch of its own.
export function batchesOf(scraps, { most = 150, bytes = 1_500_000 } = {}) {
  const batches = [];
  let now = [];
  let size = 0;
  for (const scrap of scraps ?? []) {
    const weight = String(scrap?.text ?? '').length + 400;
    if (now.length && (now.length >= most || size + weight > bytes)) { batches.push(now); now = []; size = 0; }
    now.push(scrap);
    size += weight;
  }
  if (now.length) batches.push(now);
  return batches;
}

// Only Takeout's .json files are worth reading (the pictures and .html copies are most of the folder's size).
export const isKeepFile = (name) => /\.json$/i.test(String(name ?? ''));
