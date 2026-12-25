// ONE SCRAP AS ONE PLAIN MARKDOWN FILE (the handoff's hard rule: open files any AI tool can read). The file is a small
// header between two "---" lines, then his words exactly as he wrote them:
//
//   ---
//   id: 20261202-140812-x7k2
//   made: 2026-12-02T14:08:12.000Z
//   changed: 2026-12-02T14:09:30.000Z
//   kind: note                  note (a line), points, list (a checklist), page, or project (a project's own file:
//                               its title is the name, its words the description)
//   title: Pier at dusk         his own title for it (ui/logic/titles.mjs), or empty: then its first line is its title
//   shelf: Shoots               where it was sorted to
//   sorted_by: app              app, mother or you (who put it on that shelf)
//   pinned: false
//   moved_on:                   the time he checked it off, or empty
//   archived:                   the time he put it in the archive (off the wall, kept), or empty
//   binned:                     the time he deleted it: it waits in the Bin 30 days (ui/logic/bin.mjs). Written only then.
//   filed_note: Shot in May      what he wrote when he archived it (stays after Restore), or empty
//   became: video, newsletter   what it turned into
//   became_note: Dec reel
//   from: phone                 phone, mac, keep, or mother (a note Mother wrote for him)
//   place: 1764932400000        where he dragged it on the wall (a number, higher is nearer the top), or empty
//   grew_from: 20261202-...     on a page Grow made: the id of the note it grew from (a dotted route joins the two
//                               on the wall), or empty
//   came_from: 20261212-...     on a page made from another page's Next phase (handoff 12): that page's id, or empty
//   came_as: shoot              on such a page: the phase it was made for, or empty
//   became_pages: 2026...       on a page that made pages for its phases: their ids. These three lines are written
//                               only when they have something in them.
//   project: 20261207-...       the project it is in (ui/logic/projects.mjs): off the main wall, on that project's
//                               own wall; or empty. On a project's own file: the project that one is inside
//   now_project: 2026...      a plain row left in a project when a page there became its own project (handoff 22):
//                               that project's id; opening the row opens it. Only written on such a row.
//   became_project / started_from / started_name: handoff 26 (ui/logic/notebook.mjs), only where set.
//   stage: Creation 2026-...Z  the stage of its project a note or page is in (handoff 13, 29): that stage's name and
//                               moment; it sits there whatever its date. None: from before item 29, by its date.
//   wall_color: mint            on a project's own file (kind: project): its wall's light color. Written only there.
//   stages: Idea 2026-...Z; Shoot 2026-...Z   on a project's own file: its stages, each a name then the moment it
//                               was made, first to last (ui/logic/stage-line.mjs). Written only there, and only once it has some.
//   files: 2026...-1-beach.jpg  its photos and files, kept in stkrs/files/ beside the notes (ui/logic/attachments.mjs)
//   caption_1: At the pier      a line about photo 1, one per captioned photo (ui/logic/captions.mjs), or no line
//   tint: butter                his own color for the note (Color on the bottom row; TINTS in ui/logic/dots.mjs), or
//                               no line: then it is washed in its shelf color. Written only when picked.
//   sticker: / color: / edge:   from the sticker look (Dec 2026). No longer read by the app, but kept exactly as
//                               they are, so nothing in his files is lost.
//   ---
//   His words.
//
// Mother, Claude or any other tool may read these files and may change shelf and sorted_by (see docs/MOTHER.md).

import { isFileName, MOST_FILES } from './attachments.mjs';
import { tidyTitle } from './titles.mjs';
import { captionLines, captionsFromHead, tidyCaptions } from './captions.mjs';
import { stagesFrom, stagesLine, tidyStages } from './stage-line.mjs';

export const KINDS = ['note', 'points', 'list', 'page', 'project'];
export const SORTERS = ['app', 'mother', 'you'];
export const FROMS = ['phone', 'mac', 'keep', 'mother', 'pc']; // mother: a new note Mother wrote when he asked her (docs/MOTHER.md); pc: his Windows PC
// In his one private sync repository (rounds-data), STKRS keeps its scraps in their own folder (Starky, 2026-12-03).
export const FOLDER = 'stkrs/scraps';
const ID = /^[0-9]{8}-[0-9]{6}-[a-z0-9]{4}$/;
const ORDER = ['id', 'made', 'changed', 'kind', 'kind_by', 'title', 'shelf', 'sorted_by', 'pinned', 'moved_on', 'archived', 'binned', 'filed_note', 'became', 'became_note', 'from', 'place', 'grew_from', 'came_from', 'came_as', 'became_pages', 'project', 'now_project', 'became_project', 'taken_from', 'started_from', 'started_name', 'stage', 'wall_color', 'stages', 'files', 'tint', 'sticker', 'color', 'edge'];

// On the wall: not checked off (Routes keeps those) and not in the archive (Starky, 2026-12-06: "add an archive option").
export const onWall = (s) => !s.movedOn && !s.archived;

export const isId = (id) => typeof id === 'string' && ID.test(id);
// A note's file is "<its first words> <id>.md" (readable in any notes app; ui/logic/file-names.mjs), or just "<id>.md"
// for the ones made before 6 December 2026. Either way the id ends the name, so the id is found from the path alone.
export const pathOf = (id) => `${FOLDER}/${id}.md`;
export const idOfPath = (path) => {
  const m = /^stkrs\/scraps\/(?:[^/]*? )?([^/ ]+)\.md$/.exec(String(path ?? ''));
  return m && isId(m[1]) ? m[1] : null;
};

// One line, no line breaks or header markers, so a value can never break the header.
const one = (value) => String(value ?? '').replace(/[\r\n]+/g, ' ').replace(/^-{3,}/, '').trim();
const isoOr = (value, fallback) => (Number.isNaN(Date.parse(value)) ? fallback : new Date(Date.parse(value)).toISOString());
const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);
// A field the app no longer reads: one short line, carried through untouched.
const old = (value) => one(value).slice(0, 20);
// Where he dragged it: a finite number, or null when he never moved it.
const placeOr = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const v = Number(value);
  return Number.isFinite(v) ? v : null;
};
const listOf = (value) => String(value ?? '').split(',').map((part) => one(part).toLowerCase()).filter(Boolean);

// A scrap with every field present and tidy. Gives null without a good id.
export function tidy(raw) {
  if (!raw || !isId(raw.id)) return null;
  const made = isoOr(raw.made, new Date(0).toISOString());
  const files = [...new Set(Array.isArray(raw.files) ? raw.files : listOf(raw.files))].filter(isFileName).slice(0, MOST_FILES);
  return {
    id: raw.id,
    made,
    changed: isoOr(raw.changed, made),
    kind: pick(raw.kind, KINDS, 'note'),
    kindBy: raw.kindBy === 'you' ? 'you' : '', // he picked its kind himself
    title: tidyTitle(raw.title),
    shelf: one(raw.shelf).slice(0, 40),
    sortedBy: pick(raw.sortedBy, SORTERS, 'app'),
    pinned: raw.pinned === true,
    movedOn: raw.movedOn ? isoOr(raw.movedOn, '') : '',
    archived: raw.archived ? isoOr(raw.archived, '') : '',
    binned: raw.binned ? isoOr(raw.binned, '') : '',
    became: [...new Set((Array.isArray(raw.became) ? raw.became : listOf(raw.became)).map((w) => one(w).toLowerCase()).filter(Boolean))].slice(0, 8),
    becameNote: one(raw.becameNote).slice(0, 200),
    filedNote: one(raw.filedNote).slice(0, 500),
    from: pick(raw.from, FROMS, 'mac'),
    place: placeOr(raw.place),
    grewFrom: isId(raw.grewFrom) && raw.grewFrom !== raw.id ? raw.grewFrom : '',
    cameFrom: isId(raw.cameFrom) && raw.cameFrom !== raw.id ? raw.cameFrom : '',
    cameAs: isId(raw.cameFrom) && raw.cameFrom !== raw.id ? one(raw.cameAs).toLowerCase().slice(0, 40) : '',
    becamePages: [...new Set(Array.isArray(raw.becamePages) ? raw.becamePages : listOf(raw.becamePages))].filter((id) => isId(id) && id !== raw.id).slice(0, 8),
    project: isId(raw.project) && raw.project !== raw.id ? raw.project : '', // a project too: the one it is inside
    nowProject: isId(raw.nowProject) && raw.nowProject !== raw.id && raw.kind !== 'project' ? raw.nowProject : '',
    becameProject: isId(raw.becameProject) && raw.becameProject !== raw.id && raw.kind !== 'project' ? raw.becameProject : '',
    takenFrom: isId(raw.takenFrom) && raw.takenFrom !== raw.id && raw.kind !== 'project' ? raw.takenFrom : '', // the note its words were highlighted in
    startedFrom: isId(raw.startedFrom) && raw.startedFrom !== raw.id && raw.kind === 'project' ? raw.startedFrom : '',
    startedName: isId(raw.startedFrom) && raw.startedFrom !== raw.id && raw.kind === 'project' ? tidyTitle(raw.startedName) : '',
    // A note pinned to one of its project's stages (handoff 13): the stage's name and start; only inside a project.
    stage: isId(raw.project) && raw.project !== raw.id && raw.kind !== 'project' ? (tidyStages([typeof raw.stage === 'string' ? stagesFrom(raw.stage)[0] : raw.stage])[0] ?? null) : null,
    wallColor: raw.kind === 'project' && /^[a-z]{1,12}$/.test(one(raw.wallColor).toLowerCase()) ? one(raw.wallColor).toLowerCase() : '',
    stages: raw.kind === 'project' ? tidyStages(Array.isArray(raw.stages) ? raw.stages : stagesFrom(raw.stages)) : [],
    files,
    tint: /^[a-z]{1,12}$/.test(one(raw.tint).toLowerCase()) ? one(raw.tint).toLowerCase() : '',
    captions: tidyCaptions(raw.captions, files),
    sticker: old(raw.sticker),
    color: old(raw.color),
    edge: old(raw.edge),
    text: String(raw.text ?? '').replace(/\r\n?/g, '\n'),
  };
}

// A header value as YAML reads it back unchanged (so the front matter is standard YAML, open in any notes app): plain
// when that is safe, otherwise in double quotes (a JSON string is a YAML double-quoted string). quoted() undoes it.
// No lookbehind (older Safari cannot read one): a space is never followed by #, a colon never by a space.
const PLAIN = /^[^\s\-?:,[\]{}#&*!|>'"%@`]([^:#\s]|\s(?!#)|:(?!\s)|#)*$/;
const KEYWORDS = /^(true|false|yes|no|on|off|null|~|y|n)$/i;
export function yamlValue(value) {
  const v = String(value ?? '');
  if (!v) return '';
  return PLAIN.test(v) && !/[\s:]$/.test(v) && !KEYWORDS.test(v) ? v : JSON.stringify(v);
}
export function unquoted(value) {
  const v = String(value ?? '').trim();
  if (v.length > 1 && v.startsWith('"') && v.endsWith('"')) { try { return String(JSON.parse(v)); } catch { return v; } }
  if (v.length > 1 && v.startsWith("'") && v.endsWith("'")) return v.slice(1, -1).replace(/''/g, "'");
  return v;
}
// The thread lines (handoff 12) and a tint are written only on the notes that have them, so other files keep their header.
const THREAD_KEYS = new Set(['binned', 'kind_by', 'taken_from', 'came_from', 'came_as', 'became_pages', 'now_project', 'became_project', 'started_from', 'started_name', 'stage', 'tint']);
const SAFE_AS_IS = new Set(['id', 'made', 'changed', 'kind', 'kind_by', 'taken_from', 'sorted_by', 'pinned', 'moved_on', 'archived', 'binned', 'from', 'place', 'grew_from', 'came_from', 'project', 'now_project', 'became_project', 'started_from', 'wall_color', 'tint']);

// The file's text for a scrap.
export function writeScrap(raw) {
  const s = tidy(raw);
  if (!s) throw new Error('A scrap needs an id.');
  const values = { id: s.id, made: s.made, changed: s.changed, kind: s.kind, kind_by: s.kindBy, title: s.title, shelf: s.shelf, sorted_by: s.sortedBy,
    pinned: String(s.pinned), moved_on: s.movedOn, archived: s.archived, binned: s.binned, filed_note: s.filedNote, became: s.became.join(', '), became_note: s.becameNote, from: s.from,
    place: s.place === null ? '' : String(s.place), grew_from: s.grewFrom, came_from: s.cameFrom, came_as: s.cameAs, became_pages: s.becamePages.join(', '), project: s.project, now_project: s.nowProject, became_project: s.becameProject, taken_from: s.takenFrom, started_from: s.startedFrom, started_name: s.startedName, stage: s.stage ? stagesLine([s.stage]) : '', wall_color: s.wallColor, stages: stagesLine(s.stages), files: s.files.join(', '), tint: s.tint, sticker: s.sticker, color: s.color, edge: s.edge };
  const head = ORDER.filter((key) => (key !== 'wall_color' || s.kind === 'project') && (key !== 'stages' || s.stages.length) && (!THREAD_KEYS.has(key) || values[key])).map((key) => {
    const v = SAFE_AS_IS.has(key) ? values[key] : yamlValue(values[key]);
    const line = v ? `${key}: ${v}` : `${key}:`;
    return key === 'files' ? [line, ...captionLines(s).map(([k, words]) => `${k}: ${yamlValue(words)}`)].join('\n') : line;
  }).join('\n');
  return `---\n${head}\n---\n${s.text}${s.text.endsWith('\n') || !s.text ? '' : '\n'}`;
}

// A scrap from a file's text, or null when it is not one. A file with no header is still read: its words become a
// note (so a markdown file he drops in the folder by hand shows up), given the id from its name.
export function readScrap(text, idFromName = null) {
  const src = String(text ?? '').replace(/\r\n?/g, '\n');
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(src);
  if (!m) return idFromName ? tidy({ id: idFromName, text: src.trim(), from: 'mac' }) : null;
  const head = {};
  for (const line of m[1].split('\n')) {
    const at = line.indexOf(':');
    if (at > 0) head[line.slice(0, at).trim()] = unquoted(line.slice(at + 1));
  }
  const body = m[2].endsWith('\n') ? m[2].slice(0, -1) : m[2];
  const scrap = tidy({ id: head.id || idFromName, made: head.made, changed: head.changed, kind: head.kind, kindBy: head.kind_by, title: head.title, shelf: head.shelf,
    sortedBy: head.sorted_by, pinned: head.pinned === 'true', movedOn: head.moved_on, archived: head.archived, binned: head.binned, filedNote: head.filed_note, became: head.became,
    becameNote: head.became_note, from: head.from, place: head.place, grewFrom: head.grew_from, cameFrom: head.came_from, cameAs: head.came_as, becamePages: head.became_pages, project: head.project, nowProject: head.now_project, becameProject: head.became_project, takenFrom: head.taken_from, startedFrom: head.started_from, startedName: head.started_name, stage: head.stage, wallColor: head.wall_color, stages: head.stages, files: head.files, tint: head.tint, sticker: head.sticker, color: head.color, edge: head.edge, text: body });
  return scrap && { ...scrap, captions: captionsFromHead(head, scrap.files) };
}
