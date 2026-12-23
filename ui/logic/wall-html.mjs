// THE WALL'S HTML (Dots, with whole notes as cards since 2026-12-02, rings since 2026-12-05): under the jot bar
// (index.html) the notes as cards, the pinned ones first, then the loose ones; the key to the dots and, on the phone,
// the halftone at the foot. The rings and the Mac's shelf list are in ui/logic/rings.mjs. Pure strings;
// ui/pages/wall.js puts them on the page, packs the cards into columns and wires the presses.
import { escapeHtml as esc } from './markdown.mjs';
import { ALL_SHELVES, byNewest } from './sort.mjs';
import { dotSvg } from './dots.mjs';
import { cardHtml, numbersOf } from './card-html.mjs';
import { halftoneHtml, ringFillSvg, ringsOf } from './rings.mjs';
import { byTouched, nearlyDone, projectRowOf, sectionsOf } from './wall-sections.mjs';
import { nearlyHtml, rowHtml, shelfHeadHtml } from './row-html.mjs';
import { onWall } from './scrap-format.mjs';
import { grownPages } from './grow.mjs';
import { phasesNow, threadFeet } from './thread.mjs';
import { isClosed } from './became.mjs';
import { NEW_INSIDE, projectCardHtml, projectRowHtml } from './project-html.mjs';
import { isProject, subProjectsOf } from './projects.mjs';
import { startedHtml } from './notebook.mjs';

// "5 min ago", "Yesterday", "Nov 28".
export function whenWords(iso, now = Date.now()) {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '';
  const s = Math.max(0, (now - t) / 1000);
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 2 * 86_400) return 'Yesterday';
  return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export const wordCount = (text) => (String(text ?? '').match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length;

// The live scraps by shelf: [{ shelf, scraps }], his shelves in their usual order, any shelf he or Mother named next,
// Ideas last. A pinned scrap stays on its own shelf, at the top of it.
export function groupsOf(scraps) {
  const live = (scraps ?? []).filter(onWall).sort(byNewest);
  const groups = new Map(ALL_SHELVES.filter((s) => s !== 'Ideas').map((s) => [s, []]));
  for (const scrap of live) {
    const shelf = scrap.shelf || 'Ideas';
    if (shelf === 'Ideas') continue;
    if (!groups.has(shelf)) groups.set(shelf, []);
    groups.get(shelf).push(scrap);
  }
  groups.set('Ideas', live.filter((s) => (s.shelf || 'Ideas') === 'Ideas'));
  return [...groups].filter(([, list]) => list.length).map(([shelf, list]) => ({ shelf, scraps: list }));
}

// The key to the dots, at the foot of the wall and in Options.
export function keyHtml(s = 10) {
  const one = (look, words) => `<span>${dotSvg({ color: '#313D45', ...look }, s)}${words}</span>`;
  return `<p class="key">${one({ cut: 'full' }, 'a line')}${one({ cut: 'dot' }, 'points')}${one({ cut: 'half' }, 'a checklist')}${one({ cut: 'ring' }, 'a page')}${one({ cut: 'full', pinned: true }, 'pinned')}</p>`;
}

// Options' list of shelves: every shelf, its ring (with its set fill) and "3 loose".
export function shelfListHtml(scraps, { s = 20 } = {}) {
  const row = (r) => `<li>${ringFillSvg(s, r.color, r.fill)}<span>${esc(r.shelf)}</span><span class="m">${r.count ? `${r.count} loose` : 'none loose'}</span></li>`;
  return `<ul class="shelf-list">${ringsOf(scraps).map(row).join('')}</ul>`;
}

// One group of cards under its small heading ("Loose · last 2 weeks"). wall.js packs them into columns. A project shows
// as its folder (ui/logic/project-html.mjs), a nearly finished checklist as one line (ui/logic/row-html.mjs).
// heading: the group's heading, '' for none.
function oneCard(s, now, more) {
  if (isProject(s)) return projectCardHtml(s, more.all, more);
  const nearly = nearlyDone(s);
  return nearly ? nearlyHtml(s, nearly, more) : cardHtml(s, now, { ...more, no: more.numbers.get(s.id), grown: more.grown.get(s.id), thread: more.feet.get(s.id), phase: more.phases.get(s.id) });
}
const cardsHtml = (name, list, now, more, heading = name) => `<section class="card-group" aria-label="${name}">${heading ? `<h3 class="sh rule">${heading}</h3>` : ''}<div class="cards" data-group="${name.toLowerCase()}">${list.map((s) => oneCard(s, now, more)).join('')}</div></section>`;

// Older notes as one-line rows under "Earlier · 33": four across on the Mac, one on the phone (ui/styles/wall.css).
const rowsHtml = (list, query) => `<section class="card-group earlier" aria-label="Earlier"><h3 class="sh rule">Earlier · ${list.length}</h3><div class="rows">${list.map((s) => rowHtml(s, { query })).join('')}</div></section>`;

// The words when there is nothing to show.
function emptyWords({ searching, project, archive, shelf, subs }) {
  if (searching) return 'Nothing matches that. Try fewer words.';
  if (subs) return 'No stickers here yet. Type above to add one.';
  if (project) return 'Type above to add to it, or use Move in a note.';
  if (archive) return 'Nothing in the archive yet. Open a note and press Archive to put it here.';
  return shelf ? 'Nothing loose on this shelf.' : 'Nothing loose. Type a thought above; it finds its own shelf.';
}

// The wall under the jot bar (handoff item 9A). On the main wall: the Projects row (hidden while a shelf is picked),
// then "Loose · last 2 weeks" as whole cards, pinned ones first, then "Earlier" as one-line rows. A picked shelf heads
// the list with its name. Nothing is dragged: pinned first, then the most recently changed first.
// paired: false on a phone not paired yet. shelf: show only that shelf's notes. query: the search words, on the
// highlighter in the cards (a search, and the archive, show whole cards as before). every: all his scraps, for the
// running numbers and the halftone's colors (scraps may be only the ones a search found). archive: show only the
// archived notes instead (with the ones checked off before 7 December 2026). project: the project whose own wall this
// is (the count over its stickers is the stage head, ui/logic/stage-html.mjs). stageOf: the stage each project is on, for
// its folder. all: every scrap, for the folders to find what is inside them.
export function wallHtml(scraps, { now = Date.now(), paired = true, searching = false, shelf = '', query = '', every = scraps, archive = false, project = null, all = every, stageOf } = {}) {
  const shown = archive ? isClosed : onWall; // notes checked off with the old Done button are in the archive too
  const live = (scraps ?? []).filter((s) => shown(s) && (!shelf || (!isProject(s) && (s.shelf || 'Ideas') === shelf))).sort(byTouched);
  const note = paired ? '' : '<p class="paired-note">Only on this phone for now. <button type="button" class="b-second" data-pair>Pair it with your Mac</button></p>';
  const only = archive ? '<p class="wall-note">The archive: notes put away, kept in your files. <button type="button" class="b-second" data-filter="">Back to the wall</button></p>' : '';
  const more = { query, numbers: numbersOf(all), grown: grownPages(all), feet: threadFeet(all), phases: phasesNow(all), all, stageOf };
  const notes = live.filter((s) => !isProject(s));
  const head = shelf && !searching && !archive ? shelfHeadHtml(shelf, notes.length) : '';
  const subs = project && !shelf ? projectRowOf(subProjectsOf(all, project.id).filter(onWall), all) : []; // the projects inside it
  const row = project ? startedHtml(project, all) + (subs.length ? projectRowHtml(subs, all, { stageOf }) : shelf ? '' : NEW_INSIDE) : !shelf && !searching && !archive ? projectRowHtml(projectRowOf(live, all), all, { query, stageOf }) : '';
  const tail = `${keyHtml()}${halftoneHtml(every)}`;
  if (searching || archive) {
    if (!live.length) return `${note}${only}<p class="wall-empty">${emptyWords({ searching, archive })}</p>`;
    const found = searching ? `<p class="wall-note">${live.length} ${live.length === 1 ? 'scrap matches' : 'scraps match'} what you typed.</p>` : '';
    const pinned = live.filter((s) => s.pinned);
    const loose = live.filter((s) => !s.pinned);
    return `${note}${only}${found}${pinned.length ? cardsHtml('Pinned', pinned, now, more) : ''}${loose.length ? cardsHtml(archive ? 'Archived' : 'Loose', loose, now, more) : ''}${tail}`;
  }
  if (!notes.length) return `${note}${row}${head}<p class="wall-empty">${emptyWords({ project, shelf, subs: subs.length })}</p>`;
  const { recent, earlier } = sectionsOf(notes, now);
  const heading = shelf ? '' : project ? '' : 'Loose · last 2 weeks';
  return `${note}${row}${head}${recent.length ? cardsHtml('Loose', recent, now, more, heading) : ''}${earlier.length ? rowsHtml(earlier, query) : ''}${tail}`;
}
