// HOW STKRS WORKS (Starky, 2026-12-06: "there should be a popup that shows how the app works"). It opens by itself
// the first time STKRS opens on a device, and again from Options. Plain words, one short paragraph per thing he can do,
// each beside the dot or ring it is about. Pure strings; ui/pages/how.js opens it.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { dotSvg, INK, ringSvg } from './dots.mjs';

// Each: what it is, what to do, and the dot drawn beside it (cut: as in ui/logic/dots.mjs, or 'hair' for a plain ring).
export const HOW = Object.freeze([
  { name: 'Jot', cut: 'full', words: 'Tap the green bar and it opens into a big green box: the title first, Return for the body, Checklist or Page at the top, then Save. STKRS puts it on a shelf by its words. With Checklist on, each line becomes something to tick. The X keeps what you wrote for next time.' },
  { name: 'Title and shelf', cut: 'ring', words: 'Open a note to change its title at the top, or to give it one. Tap the shelf name above it to put the note on another shelf.' },
  { name: 'The dot', cut: 'ring', words: 'Open a note and tap the small dot at its top to change what kind it is: a line, points, a checklist or a page. The words stay.' },
  { name: 'Tick', cut: 'half', words: 'Tick items right on the card or in the note. Done ones fold away under the list; tap "done" to see them.' },
  { name: 'Order', cut: 'hair', words: 'Pinned notes come first, then the newest. Notes from the last two weeks show whole; older ones wait as one line under Earlier, and changing one brings it back up. Pin keeps a note at the top: press the pin in the corner of any card, no need to open it.' },
  { name: 'Press and hold', cut: 'hair', words: 'Press and hold a sticker or a project folder on the wall (or right-click it on the Mac) to pick it out and see its options: change its color, pin it, open it, archive it or delete it. Delete always asks first, and deleting a folder puts its stickers back on the main wall.' },
  { name: 'Attach', cut: 'points', words: 'The paperclip at the foot of the open green box, or Attach in an open note, adds a photo or any file. Photos are made smaller to keep things light; everything stays in your own notes, never anywhere public.' },
  { name: 'Archive', cut: 'hair', words: 'Archive is how a note is closed: it asks what it became, where it went, and for a file if you have one, all optional. The note leaves the wall and shows in Routes. Open the archive from Options; Restore puts a note back.' },
  { name: 'Weekly review', cut: 'hair', words: 'Once a week STKRS asks if you want to look through notes nobody has touched in two weeks. Go one by one, archiving, keeping or deleting each, or tick several in a list and archive them together. A note you open from the review comes back to it when you close it; the back arrow steps out to the wall, and the review waits until you press Finish. It is always in Options too.' },
  { name: 'Page', cut: 'ring', words: 'Page turns a note into a page where it is, with its words, for long writing and a few plain tools: headings, bullets, checkboxes, bold and italic. It keeps its place, shelf, pin and color, and remembers what it started as. Undo turns it back.' },
  { name: 'Take it to a new note', cut: 'full', words: 'Highlight some words in an open note or page and a small plus shows beside them. Press it and pick Note or Page: a new one with those words, in the same project or on the main wall. The words stay where they were too. Open shows the new one; Undo takes it back.' },
  { name: 'Log', cut: 'ring', words: 'A new page is just writing. Press Update in its row of buttons to start its log: type an update, add a photo or file with the clip, and press Return. Each one is dated, newest first, and from the first one the log stays beside the writing (the Log tab on the phone). The small plus on a page\'s card adds one from the wall.' },
  { name: 'Projects', cut: 'hair', words: 'A project holds stickers that belong together, as a folder at the top of the wall. Press the + at the end of that row, or use Move (under More) in a note to put it in one. When an idea grows big enough, press Project in the note or page, and name it: it becomes its own project. The note stays where it was; the new project starts with a line, Where it started, that opens it, and the note says Became a project. Inside, the jot bar adds to the project.' },
  { name: 'Notebook', cut: 'ring', words: 'Inside a project, the switch at the top shows it as a wall of stickers or as a notebook: its pages in a list, with the stickers that are not pages yet under them. It remembers which you chose for each project. On the Mac the page opens beside the list and New page starts one; on the phone the jot bar starts a page.' },
  { name: 'Stages', cut: 'hair', words: 'A project can have stages, named by you, in the Stages column: on the Mac down the right of the project, on the phone under Stages in the switch at the top. Next stage starts one, and the time before the first becomes Idea. Under each stage is what came in during it: notes, pages, page updates and project updates. A project opens on its current stage, showing what came in during it; press another stage to see only what came in then, or Show all stages for everything. Move in a note or page puts it in a stage of your choice, whatever its date; By date puts it back. Archive project in its settings puts it away whole; Delete project there asks first, and lets you keep what was in it.' },
  { name: 'Project updates', cut: 'ring', words: 'The green bar at the top of the Stages column adds an update about the whole project. It lands in the current stage, dated like a page\'s. A page keeps its own log, as before.' },
  { name: 'Next phase', cut: 'full', words: 'Tap what the idea is turning into, like a shoot or a post. A page shows its path as one line of dots, each page of its thread a dot to open, with the Next phase ring at the end. Picking a phase asks first, with Cancel to step back. On a small note, Keep it here keeps the idea in one note: it becomes a page in place, and its log starts a part for the phase, so the log reads phase by phase; or give the phase its own page. On a page, a phase always makes a separate page, joined to this one, in the same shelf and project (and offers to start a stage of that name). Press a picked phase to take it off. Archive asks the rest when you close it.' },
  { name: 'Rings', cut: 'hair', words: 'One ring for each shelf. Tap a ring to see only its notes; tap it again to see them all.' },
]);

const mark = (cut) => (cut === 'hair' ? ringSvg(20, INK, 1.5) : dotSvg({ color: INK, cut }, 20));

export function howHtml() {
  const head = `<div class="sheet-head"><button type="button" class="ring-btn" data-act="close" aria-label="Back to the wall">${icon('back')}</button>
  <span class="sh">How it works</span><span class="ring-space"></span></div>`;
  const rows = HOW.map((h) => `<li>${mark(h.cut)}<p><b>${esc(h.name)}</b>${esc(h.words)}</p></li>`).join('');
  return `${head}<div class="sheet-body how"><ul class="how-list">${rows}</ul><button type="button" class="b-second" data-act="close">Got it</button></div>`;
}
