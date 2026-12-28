# How STKRS looks: Dots

Starky's pick, 2026-12-02, from three directions, after turning down the sticker look ("the aesthetic is NOT working")
and a mix of stickers with dots ("go back to the original dots"). It comes from two references he keeps: the Walter
Marti-Süess 1960 card (colored dots, thin diagonal strokes, tiny corner text, big empty paper) and a grid of split
circles (one circle, many cuts). The mockups are in his Drive (`Claude/loose-thoughts-mockups/dots-2026-12-02/`); none
are copied here.

**Rings, halftone and the green bar** (Starky, 2026-12-05: "perfect, ship it", after saying the wall "still feels
plain"; mockups in `Claude/loose-thoughts-mockups/cover-2026-12-05/`). The dot field became one ring per shelf, a
halftone rises from the bottom, and the jot line became a solid chartreuse bar. Turned down on the way, not to come
back: a giant count, dots printed over each other or over a number, one dot per note that multiplies, a grey wall
behind the cards, a big dot cropped at each card's corner.

## The idea: every scrap is a dot

- **Color is the shelf** (`ui/logic/dots.mjs`): Clients & calls crimson `#A1062A`, Shoots & looks tangerine `#FF8A3D`,
  Video violet `#6B3FD9` (cobalt until 2026-12-06, to match icon D), Writing print green `#13803F`, Apps ink `#313D45`, Lists & errands mango `#F6CF3A`, Ideas teal
  `#57BDA2` (the softer two from the rings mockup, 2026-12-05). A shelf he or Mother named is slate `#6B7780`.
- **The cut is the kind**: a line is a full dot; points a thin ring (12% of the size) with a small full dot in the middle
  (42% of the radius); a checklist a thin ring with its left half filled; a page a thick ring (28%). The stored words are
  `note`, `points`, `list` (a checklist; the old word stays so older scraps load) and `page`. Mango's thin ring is drawn a step darker (`#E0B520`) so it reads on a phone, never with an outline.
- **Pinned**: one 1px ink hairline at 45 degrees through the dot, running past it on both sides.
- **Color is never the only signal**: the shelf's name is always written beside it, and a card's foot says "2 of 5 done",
  "4 points", "to a shoot", "412 words", "today". Every card has words for VoiceOver ("Kit. a checklist, Video, pinned,
  1 of 2 done").
- Nothing prints over anything: rings touch but never overlap.
- **Ticked items fold away** (Starky, 2026-12-06): a card shows only what is left to do (its foot still says "2 of 5
  done"). In an open checklist the ticked items sit under the list in a closed group, "2 done" in quiet grey; a press opens
  it, and it stays open while the note is open. The file keeps every line where he wrote it.

## The rings (`ui/logic/rings.mjs`)

- One ring per shelf, always all of them, in his order (Clients & calls, Shoots & looks, Video, Writing, Apps, Lists &
  errands, Ideas), then any shelf he or Mother added, A to Z, in slate. No total number anywhere.
- A ring is outlined in its shelf's color (about 4.5% of its width, never under 3px) and filled flat from the bottom to a
  set level, a wave for the look (Starky, 2026-12-07): 30, 45, 60, 75, 60, 45, 30% across his seven, fullest in the
  middle row of the Mac's cluster; an added shelf starts the wave again. The fills never follow the counts.
- Each ring is a button: it shows only that shelf, and again shows all. It says "Lists and errands, 3 of 4 loose".
- Mac and iPad: the app icon (icon D, 168px) centred at the top of the left column, where a cluster of rings used to be
  (Starky, 2026-12-12: the old app icon goes in the app; the rings never became the icon). Under it the shelf list: every shelf,
  a 16px ring with the same fill, the name, a two-digit count in small mono ("03"); empty shelves in grey words.
- Phone, and a Mac window narrower than 900px: one row across the top, 46px rings evenly spaced; past seven they shrink
  (36px at the least), then wrap. No shelf list.

## The halftone

- A grid of dots 13px apart, strongest at the bottom edge and fading to nothing going up, colored by a bottom-to-top
  blend of the colors of the shelves in use (the last in his order at the bottom). CSS masks only, no image, hidden from
  screen readers, never behind words. None when nothing is loose.
- Mac: what is left at the foot of the left column under the shelf list, 40 to 200px. Phone: about 150px at the foot of
  the wall, after the key.

## Chartreuse, the one accent

- `#E2E600`, used like a highlighter: always a block behind ink words, never a line, never words on white, never a shelf
  color. It sits behind the open tab's word (Wall or Routes), the shelf he filtered to (the row on the Mac; a small
  block under the ring on the phone), the words he searched for inside the cards (`ui/logic/highlight.mjs`). Nothing is
  dragged since 2026-12-08.

## The frame

- The Mac draws the page a size up (1.2 times, 1.35 on a screen wider than 2000 points; View > Bigger Text, Smaller
  Text, Usual Size change it and it is kept), because it is read from further back than a phone (`mac/TextSize.swift`).

- **The iPad** (Starky, 2026-12-09): the phone site on a touch screen whose short side is 600px or more takes the Mac's
  look, full screen with no window edge (`ui/logic/screen-look.mjs`): the shelves column in landscape, the rings row in
  portrait, a note opening over the wall. A 56px bar with 42px ring buttons for a finger. Its notes and pairing stay the
  phone's.

- Paper `#FAFAF7`, ink `#313D45`, grey `#55616A` for small words. Figtree only (`ui/fonts`, served with the app).
- STKRS in quiet capitals (800, tracked .18em). Wall / Routes in quiet capitals, the open one on a chartreuse block.
- Ring buttons: 44px, a 1.5px ring, a thin line icon (`ui/logic/icons.mjs`), small capitals under them in the scrap.
- **The pinned top** (Starky, 2026-12-06; beige was turned down): the top never scrolls. It sits on a faux white band,
  `#F3F2EB`, with a 1px ink hairline along its bottom; the wall below stays paper `#FAFAF7` and the cards scroll under
  the band with their usual margins. Phone: the bar, the rings (never shrunk) and the jot bar are one band, about 30% of
  the screen, running up under the notch; `theme-color` and what a pull past the top shows are `#F3F2EB` too, and the
  "Loose" label scrolls with the cards. Mac: the title bar is faux white, and the jot bar sits on the band at the top of
  the wall column; the shelves column is as it was (`ui/styles/band.css`).
- "What's loose?" is a solid chartreuse bar: 10px corners, 64px tall on the Mac and 60px on the phone, ink words at 600,
  the Checklist switch and the + ring inside it. Other typing happens on a line: one 1px rule under the words.
- Never: a black bar, a yellow pill wordmark, tilt, label-maker tape, grain, wall textures, shadows, glow,
  "Something else" choices, emoji.

## Screens

1. **Wall.** The rings, then the chartreuse jot bar, with a Checklist switch beside the ring + (a half dot and CHECKLIST in quiet
   capitals, underlined while on: the first line becomes the title, each line after it a ring to tick; bullets typed
   without it make points). While Checklist is on, every line after the title shows a ring as he types ("○ milk"); the rings
   become boxes when it is kept. **On the phone (handoff 15, Starky 2026-12-13, mockup 18)** the bar is only "What's loose?"
   ("Add to this project" in a project) and the ring +. A tap opens it downward into one chartreuse box that fills the
   screen to the keyboard, over the band, rings and wall (a quick clip-open, no bounce). Above it on the faux white band:
   a ring X (an empty box is not kept; one with words stays as a draft on the device for the next open), Note | Checklist
   | Page as one set in a thin grey frame (full dot / half dot / page ring and quiet capitals; Note is on at the start, and a
   white box with a thin ink edge slides to the one that is on, Starky 2026-12-21; the "Title" caption reads "Page title"
   or "Checklist title" to match; under 340px the dots drop and the words stay),
   and a dark ink Save, always top right, so the keyboard never covers it. Inside: a small "Title" caption, the title line
   (22px, 600) where the cursor starts, a thin ink rule, then the body (16px; grey hint "Return to write more. Or just
   Save."). Return in the title, or a tap below it, goes to the body; the body scrolls inside the box. Save: title only =
   a plain line note; title + body = the body with that title (no title popup on the phone); Checklist on = each body
   line a ring; Page on = a page. The paperclip is a ring at the foot of the box, right, with Bullet beside it on a plain
   note (Starky, 2026-12-27; `ui/logic/jot-bullets.mjs`): a dot shows as he types, Return carries it on, kept as "- "; picked files wait at its foot,
   left, as white pills. **The Mac too** (his pick, 2026-12-13: "maybe the mac doesn't fill the entire screen but it
   comes down"): the same bar and box, but the box drops down from where the bar was, over the wall (at most 640px tall,
   1px ink edge, 12px corners), and the wall stays in view; a click on the wall closes it like the X (and opens
   nothing). Return in the body writes more; Command-Return or Save keeps it. The title popup after the plus and the
   blinking block are gone everywhere. Then **whole notes as cards** (Starky, 2026-12-02), "Pinned" first, then "Loose", under small
   grey capital headings, never shelf headings. A card: white `#FFFFFF`, a 1px ink edge, 10px corners, 12px padding, 14px
   gaps on the phone and 18px on the Mac (room for the routes, and no more: Starky, 2026-12-06), no shadow, tint or tilt. Top to bottom: a 14px dot (with its hairline if pinned) and the shelf name in small grey (a small pin ring sits at the right of this line, filled when pinned: one press pins or unpins without opening the card, Starky 2026-12-09)
   capitals, the title 14.5px 600, the contents, a small grey foot. A checklist shows every item and its dots tick right
   on the wall; points show every bullet; a page shows its opening lines; a line shows its words. Past 12 items or 8
   lines a card is cut and the foot says "and 9 more". Cards pack Keep-style into the shortest column (`ui/pages/wall.js`):
   two on a phone; on the Mac three, one more per 260px, two when narrow. The key at the foot. On the Mac each card has a small mono
   label at its bottom right, "No. 004 · 5 Dec": its running number (counted from his first note, moved-on ones too) and
   the day it was made; not on the phone, where it would wrap. An empty wall is seven empty rings, the jot bar and one
   short line of words.
   **Type that follows the note** (Starky, 2026-12-06, `ui/logic/note-type.mjs`): a plain note (no checklist, no points,
   not a page, no ticks or bullets inside) is set by how long it is, counting all its letters: up to 14, the title at
   1.9 times today's card title; up to 34, 1.5 times; up to 60, 1.2 times; longer, the normal title. The big sizes are
   700, line height 1.12, tracked -0.01em, and about 15% bigger again on the Mac. A big title never breaks a word or runs
   past three lines: it steps down a size until it fits its card (`ui/pages/fit-type.js`).
   **Page turns a note into a page in place** (handoff 21, Starky, 2026-12-15: "keep it in place"; it was Grow, which
   from 2026-12-06 made a second page beside the note). The ring reads Page; it asks first ("Turn this note into a
   page?", Make it a page / Not now), then the same file, id, card, place, shelf, project, stage, pin, color and files
   become a page, words untouched, its log starting "Started as a line: …" (`turnToPage` in `ui/logic/thread.mjs`, the
   same turn as Next phase's Keep it here). The top line says "A page · started as a line · …". "Now a page." with Undo,
   which turns it back while nothing has been written since. A Next phase's "Give the X its own page" is now the one
   way to start a separate page. **Routes on the wall** (Starky, 2026-12-06, `ui/logic/wall-routes.mjs`): a page made
   beside a note (old Grow pages, `grew_from:`; or a phase's own page, `came_from:`) keeps a route to it. While both cards are on the wall a dotted ink line joins them: #313D45, 1.5px, round dots (dash 1, gap 5),
   with a 7px solid ink dot where it meets each card's side, level with the shelf dot. It runs only through the gaps
   between cards, with square corners, never over a card; when there is no way through, nothing is drawn. Drawn again,
   without animation, after a filter, a search or a change of width; never
   pressable.
   **Keep it here** (handoff 20, mockup 14-phase-keep-here, `keepHere`, `takeOff`, `phaseParts` in `ui/logic/thread.mjs`):
   on every kind of note and on pages, a Next phase asks under the path (a white box, 1px ink, 10px corners): "This
   idea is becoming a newsletter.", "Keep it in this note? It stays one piece, and its log starts a Newsletter part from
   today.", then "Keep it here" (main action) over "Give the newsletter its own page" (second action). Keep it here
   turns a line, points or a checklist into a page in place (same file, same card, the writing untouched; its log starts
   "Started as a line: <first line>" on the day it was made) and writes a dated "Next phase: a newsletter" line where the
   phase's part starts. The path reads Idea, then each phase kept, the last with chartreuse behind its name and "NOW"
   under it; those dots do not open anything: pressing one asks under the path "Not a video after all?" / "Take Video off
   this page's path. Every update in its log stays." with "Take off Video" (main) and "Keep it" (second) (Starky,
   2026-12-21: "there needs to be a way to undo that"). Keep it here, its own page and taking a phase off each end with
   a line that has Undo: right after Keep it here, Undo puts the note back exactly as it was (a line is a line again)
   while nothing has been written since, otherwise it takes the phase off; Undo after its own page removes the new page
   and the first page's mark and link (`unlinkPage`). The log reads in parts like a project's stages, newest first: "PHASE 2 · NOW",
   the name, "SINCE 13 DEC", the update bar and that part's updates; then "PHASE 1", "Idea", its dates and updates.
   An update sits in the part current when it was written. Pressing a picked phase takes it off: its line goes and its
   part folds into the one before, every update kept; it stays a page. Old "Just mark it" marks count as kept here (a
   mark with no line starts on the day it was last changed). The card's foot reads "Page · now a newsletter". The stage
   offer to start a stage follows only its own page; when the project has a stage of that name, both ways offer to move
   the page there (Starky, 2026-12-24: "Keep both, offer to match"). Both ways are offered on every page (Starky,
   2026-12-24: "Offer both on every page"), and every page has its log from the start ("Always"). The short message is a paper box with radius 8 that sits above an open note's
   action rings. **A thread of pages** (handoff 12, mockup 14, `ui/logic/thread.mjs`, `thread-html.mjs`,
   `ui/pages/phase.js`): "Give the shoot its own page" (it was "New page for the shoot", with a first-words line that
   is gone). The new page is named "noise:MCHN [shoot]", sits beside the first in the same shelf and project
   (`came_from:`/`came_as:` on it, `became_pages:` on the first) and opens in its place; its log starts with the app line
   "Started from the idea." and his words. **The phase path** (handoff 14, Claude's suggestion, no mockup): on a page the
   Next phase row is one line, always shown: the thread's pages left to right in time, each a 14px filled dot in its
   shelf color with its name under it (the phase word, the first page's own name), joined by the ink hairline; this
   page is the page ring with its name bold and "this page" in small grey; a phase only marked is a dot with no link;
   an archived or binned page is a plain grey name (a binned one named by its phase, else "Gone"). The last page of the
   thread ends with an empty ring, "Next phase", that unfolds the choices under the line; they fold after a pick, a
   press elsewhere or the ring again. A page that moved on has no ring. Past six stops the middle folds into "+n",
   which unfolds on press. No "Came from" or "Became" words any more. A page made by a phase never shows that phase
   again as a marked dot (handoff 18), and no two dots in a row are the same phase unless the second has a page;
   `bin/fix-self-marks.mjs` cleaned the pages saved that way. The log reads
   "Log · the whole thread": this page's updates open under "Shoot · this page", every other page of the thread one
   folded line (phase, day, update count, arrow) that opens it. Cards add "became a shoot" / "from the idea" to their
   foot, and the dotted route joins them. **The stage offer** (12B, mockup 15): right after a new page in a project whose
   current stage has another name, one line under the head: "This page is a shoot now. The project is still on Idea.
   Start a Shoot stage for <project> too?" with "Start Shoot stage" (chartreuse) and "Not now". Start makes the stage
   with the new page in it, and he goes to it; either answer, or leaving the page, ends it for good.
   **Photos and files** (2026-12-06, `ui/styles/files.css`): a card shows its first photo in a fixed 4:3 box
   (6px corners, the faux white behind it while it loads, so the wall never jumps) and names its other files in one grey
   line with a thin ring; the open note shows every photo whole and every file as an underlined name, each with a quiet
   REMOVE. **Titles and the shelf** (2026-12-07): his own title sits at the top of the open note in a borderless box set
   like the note's title (24px phone, 21px Mac, 600), "Add a title" in grey when empty; on the card it is the title and
   every line of his words shows under it (a titled short note is never set as a poster). The shelf's name at the top
   of an open note is a button (its dot, its name, a small hairline chevron) that opens Move at the top of the note.
   **A page is just writing** (handoff 22, Starky 2026-12-20: "should we simplify what pages are and then that way it
   makes the project feel like the more obvious, robust option?"): a page with no updates shows no log anywhere: no
   Writing / Log tabs, no log column, no green bar (`hasLog` in `ui/logic/thread.mjs`: an update, a phase kept here or a
   thread of pages). Every page's row has one more ring, Update (the plus), after Attach, and keeps it once the log is there (Starky 2026-12-21): it shows the log with the cursor in its
   bar (the Log tab on the phone and in a docked page). From the first update on it looks as below. A note turned into
   a page only has its "Started as" line, so it starts bare too.
   **Make this a project** (handoff 22, `ui/logic/own-project.mjs`, `ui/pages/page-acts.js`): the Project ring (two
   stacked squares) sits in the row where Move was, on any note or page (handoff 23); it is the one way (Move no longer has "Start a project from this").
   It asks for the name first in the popup ("Name the new project", an empty box, the note's own title to press under
   it, Make it a project / Not now; Starky 2026-12-21: "it should ask you to name that project first"). It goes nowhere
   without a name. Then: the project (its card where the note was on the main wall, or at
   the top when it came from inside a project), the project opened, and "Now its own project: X." with Undo. A page's
   log gets the app line "Made into a project: X" (a page with no log starts one with it).
   **Where it started** (handoff 26, Starky 2026-12-21: "what if the new pinned note said, 'Where it started:' and then
   had the name of the last note after it"; `ui/logic/notebook.mjs` startedHtml / becameProjectHtml): the note stays
   exactly where it was (its project and stage, or the main wall). The new project is empty but for a **luggage tag** on
   top of its wall and its notebook (item 29, Starky, 2026-12-21: "the where it came from button should look more
   interesting"; `.tag`, `tagHtml`): two left corners cut off, a punched hole with a short dotted string, a pale butter
   wash, "WHERE IT STARTED", the note's name (800), "PAGE · IN NOISE:MCHN · 20 DEC" in small mono and an arrow ring. The
   whole tag opens the note where it lives; no press once the note is archived or binned. The note gets the same tag in
   mint, "BECAME A PROJECT" and the project's name, which
   opens it, and its card's foot adds "became a project". Files: `started_from:` + `started_name:` on the project,
   `became_project:` on the note. The rows item 22 left ("X · now its own project", `now_project:`) still open their
   project; `bin/where-it-started.mjs` turns item 22's projects into this (dry run first, `--yes` to do it).
   **A page's log** (handoff 8B, mockup 03, `ui/styles/log.css`): on a wide Mac window the page and its log sit in two
   columns (the log 340px, a 1px ink rule at its left, sticky); in the small window and on the phone it stacks under the
   writing. "Add an update" is a chartreuse bar with the clip and a ring plus; each update hangs on one hairline with a
   hollow ring, its date in mono caps ("7 DEC · 9:12"), the words, photos whole and files as ink chips, then a quiet
   REMOVE (red Sure? on the first press). The app's own lines sit on a solid dot with no Remove. A page's card has a
   small ring plus in its bottom right corner that opens the same bar on the card. The bar lives with the log only
   (handoff 11, mockup 13): on the Mac it is one line (about 44px, 14.5px words, 32px rings) at the top of the log
   column under "Log · N updates", and the writing side has no bar, so Pin / Attach / Move / Share / Archive / Bin keep
   the bottom row to themselves. On the phone the Writing tab has no bar; on the Log tab ("Log · 3") it is pinned at
   the foot above the home bar, one line (about 48px), in the buttons' place.
   **Projects** (handoff 8A, mockups 01 and 02; folders since 9A, mockups 06, 07 and 12, `ui/styles/projects.css`): on
   the main wall projects leave the cards and sit in their own row under a small "PROJECTS" caption with a hairline. Each
   is a folder: a tab at its top left (86 by 12), 10px corners, the 1px ink edge, filled with a deeper step of its wall
   color (Mint's is #13803F, Butter's #F2B600, Mist's #0A4FD6, Peach's #FF8A3D, Lilac's #6B3FD9, each 30% into white),
   and straight on the color "PROJECT", the name (800, 24px, as he typed it), the description (two lines at most) and
   "5 STICKERS · 2 PAGES" in small mono; on the Mac one dot per sticker at the right of the count. Two across on the
   phone; the row wraps; the most recently changed project first. Every folder is the same size (Starky, 2026-12-09):
   the name takes two lines at most and the count sits at the foot. Only a ring plus (52px, no folder, no words; "New
   project" for VoiceOver) always ends the row: it asks only for a name and opens the empty project. The row hides while a shelf is picked.
   **A project inside a project** (Starky, 2026-12-21: "allow nest of projects in wall"; `ui/logic/nest.mjs`): a project's
   wall has the same Projects row over its stickers, with the + at its end; with none in it yet, one small second button,
   "New project inside", sits there instead. The head says "IN <the outer project>" over the name and back goes up one.
   A folder's count adds "1 project". Move project (its settings, or a held folder's Move) asks where in the popup, with
   Undo; never into itself or what is inside it. Deleting one moves what is kept up a level; archiving one puts away what is inside.
   Inside, the band stays faux white: on the phone the project head (back ring, "PROJECT" over the name, settings ring)
   takes the top bar's place; on the Mac it sits over the jot bar. The wall below is the project's light color (Mint
   #E9F3EA, Butter #FBF3D0, Mist #E8EEF4, Peach #FBE9DD, Lilac #EEEAF4), down to the bottom of the phone. Settings is a
   sheet at the foot of the phone and a popup on the Mac; the chosen swatch has a 3px ink ring and its name in bold ink.
   **The calmer wall** (handoff 9A, `ui/logic/wall-sections.mjs`, `ui/logic/row-html.mjs`): every card is washed in its
   shelf color (`color-mix(in srgb, <shelf> 13%, #fff)`; the ink edge, kind dot and shelf name stay). "LOOSE · LAST 2
   WEEKS" holds notes made or changed in the last 14 days as whole cards, pinned ones always here and first; "EARLIER · N"
   holds the rest as one-line rows (kind dot, first line cut to one line, the date in small mono, washed), four across on
   the Mac (two in a narrower window), one on the phone; past 24 rows they go by month, each heading folding its rows, the
   newest ones open until a dozen rows show (2026-12-24). With more than five projects the row shows the four newest and
   "All 11 projects". A draft waiting in the green bar says "Draft, not kept yet" over its words. A checklist of 10 or more items with 90% or more ticked (not
   all) is one line: dot, title, a 3px ink bar on a pale track, "3 TO GO". Big type only in Loose. A picked shelf heads
   the list: a 30px dot, "SHELF · 10 LOOSE", the name (800, 24px phone, 28px Mac), and "ALL SHELVES" with a ring X; on
   the phone the other rings fade to 28%. Nothing is dragged (Starky, 2026-12-08: "let's leave the dragging
   altogether"): pinned first, then the most recently changed first.
   **The notebook** (handoff 9B, mockups 04 and 08, `ui/logic/notebook.mjs`, `ui/pages/notebook.js`,
   `ui/styles/notebook.css`): inside a project a Wall / Notebook switch (two small caps words in an ink-edged box, the
   open one on chartreuse) sits beside the name on the Mac and in a row under it on the phone; the choice is kept per
   project on that device. The notebook lists pinned pages first under "PINNED" (handoff 22: the page a project was made
   from is pinned, so it heads the list and is the page the Mac opens first), then "PAGES" (title, then "38 WORDS · 2 UPDATES · 7 DEC" in small mono), most
   recently changed first, then "NOTES · NOT PAGES YET" as one-line rows. On the Mac the list is a 290px ink-edged
   column with a New page row on top (it asks only for a title), and the open page is a white ink-edged sheet docked
   beside it (no dimmed wall), the first page opened on entry; the jot bar hides. On the phone the rings hide, the jot
   bar reads "New page" and makes pages, and a page opens full screen. Any note in a project names it in small caps
   over its shelf; a page in a project keeps its "Add an update" with its log, like any page (handoff 11). **A page
   docked in a project on the Mac** (handoff 16) gets the phone's Writing / Log tabs under its phase path, held at the
   top of the sheet on a white strip so the writing keeps its scroll place: Writing shows only the writing, full height;
   Log shows the page's log with its bar on top in a 560px reading column. The Stages column stays at the right in both.
   With two green bars on screen, the page's reads "Add an update to this page" and the project's (always) "Add a
   project update"; a page on the main wall keeps "Add an update/context" beside its writing.
   **Stages** (handoff 9C, mockups 09 and 10; the column since handoff 10, `ui/logic/stages.mjs`, `ui/logic/stage-changes.mjs`,
   `ui/logic/stage-column.mjs`, `ui/logic/stage-column-html.mjs`, `ui/pages/project-log.js`, `ui/styles/stages.css`):
   named places (item 29, Starky, 2026-12-21: "you should always be able to jump back and forth between stages though
   without losing any info"; mockup 23), project-wide; the log is per page (Starky, 2026-12-12). What he adds lands in
   the stage he is on and stays there until he moves it; going to a stage changes only what shows and where new things
   land (kept per device, `ui/components/stage-here.js`). There is always at least one ("Started" until he names it).
   **Name its stages** (`ui/logic/name-stages.mjs`, `ui/pages/name-stages.js`) opens over a project just made, a popup in the middle on
   the Mac and a sheet from the foot on the phone: numbered lines to type on (Return: the next), names he has used as
   choices, a ring plus "Another stage", Start project (main), Cancel (no project after all) and "Skip, name them later".
   **The stage line** (`.stage-line`) sits in the project's head: "STAGE 2 OF 4" over the name (800, 19px on the phone),
   then a dot per stage joined by hairlines: filled ink when it holds something, an ink ring when empty, a chartreuse
   ring round the one he is on; a dotted line and a small ring plus. Each dot is 44px tall to press. More than five fold
   to the first, his and its neighbors, and the last, with "+3" between. On the Mac every name sits beside its dot when
   there is room; in a narrow or Small window the line takes its own row under the project's name. The wall and the
   notebook's list are headed "2 STICKERS IN THIS STAGE" on a hairline. A project's folder shows the same dots and name.
   **The Stages panel** is the project's right column on the Mac (340px, 380px in a window of 1400 or more, a 1px ink
   rule at its left, on its Wall and its Notebook) and the phone's third tab, Stages. On top the switch (Starky,
   2026-12-22: "it should have a way of switching between stages and then each stage has its own log"): a row per stage,
   its dot, "STAGE 2", its name (700) and "2 STICKERS · SINCE 21 DEC" or "EMPTY" in small mono; the one he is on is a
   filled row with no line (white on the phone, cream on the Mac; Starky, 2026-12-28), "YOU ARE HERE", Rename
   and Delete; every other row goes there, with Go to. Then All stages (everything in one run, newest stage
   first; what he adds still lands in the stage he is on) and a ring plus "New stage", which goes at the end, empty. Under it the chartreuse "Add a project update" bar and that stage's log:
   one row per thing, newest first: notes and pages (their kind dot in the shelf color, the line, "PAGE · 12 DEC") and
   page updates (a thin ring, the words, "12 DEC · 12:19") open them; **the small mono always sits under the words,
   never beside them** (Starky, 2026-12-22: "we shouldnt make space so much that you cant read things"); the project's
   own updates (a diamond) are a box he can change and a small x that asks. Stage 1 ends with "Project started".
   **Delete** always asks. Empty: once. Full: "Keep them in the project" (the stage before; from the first, the next),
   "Move them to the main wall", "Delete them" (big choices), Cancel. Archived notes are never deleted with a stage.
   **Move to a stage** (handoff 13): in Move, a note or page in a project with more than one stage gets a small "PROJECT
   STAGE" heading (handoff 22: "Stages" is only ever a project's word; on a note or page the phase control is always
   "Next phase") and the stages as rows, first to last, the one it is in bold with a full dot. In the files: every note
   says `stage: <name> <moment>`, matched by the moment; a page's updates go with the page; what is from before item 29
   says nothing and sits where its date falls (`stageAt`). Inside a page nothing
   changes: its own log, no stage controls. Archive project (in its settings) is the Archive popup: the
   project file is archived and its stickers stay with it, off the main wall; Routes shows it by what it became;
   Undo, or Restore project in its settings from the archive, brings it back.
   **Captions** (2026-12-07): a photo added to a note that already has words is offered a caption in the popup,
   the photo shown above the question; the caption is one grey line under the card's photo and a box under the photo in
   the open note (no border, an ink line while typing, Return keeps it). The green box has a paperclip ring at its foot (handoff 15); picked files wait beside it as white pills with an
   ink edge. With Attach the open note has seven buttons (eight with Color): on the phone they sit in ONE short row of 36px rings with 8.5px words (Starky, 2026-12-15: two rows of four took too much space); in a narrow Mac window, two rows of four. With a mouse the Mac's and PC's rings are 36px too, and a note docked in a notebook always keeps them in one row, 72px tall (Starky, 2026-12-21: "this is taking up too much space. it can be more economical"); an iPad keeps 44px rings. Color opens its papers as choices (`.b-choice`), a round dot of the color beside each name, like a project's wall colors. It opens at the foot of the note in the bottom row's place, with an X, until a pick or the X (Starky, 2026-12-16). American spelling everywhere (Starky, 2026-12-16: "no colour with a u"). **Four and More** (his pick, 2026-12-16): the row is Pin, Attach, Move, Share and More (three dots); More opens Page, Archive (Restore), Bin and Color in the same foot panel with an X. **Next phase** on a note is a clear button (`.b-second`, a plus, "Next phase"), not a grey "Not yet" line. A grown page's foot says "Page · grew from a note"; any other page's, "Page · 201 words". Turned down:
   round cards, ovals, cards overlapping, a wide pinned card, tilted cards.
   **The order** (`ui/logic/wall-sections.mjs`): pinned first, then the most recently changed, so changing an old note
   brings it back up. Dragging went on 2026-12-08; a note's old `place:` line stays readable in its file but no longer
   decides anything on the wall.
2. **Open scrap.** It opens over the wall (the whole screen on a phone, a popup in the middle on the Mac; the weekly review, Options and How it works too, 620px wide and as tall as what is in them, never a panel at the far side: Starky, 2026-12-22). Its top is
   quiet so the writing shows at once (Starky, 2026-12-09): one line, a 22px dot then small grey words (kind, progress,
   where it came from, the date, with dots between), and under it "NEXT PHASE" folded to one small line naming the
   picks ("Not yet") that opens the path of rings. The writing is 19px (items too), the title 23px on the Mac. Pressing the dot
   shows the four kinds, each with its dot and name, the one it is now in bold; picking one changes it (points to a
   checklist adds empty ticks, a checklist to points drops them, the words stay). A card pressed on the Mac opens with the cursor already in its words, ready to type; a checklist opens at its top with nothing picked (Starky, 2026-12-09).
   The title 26px 600, a checklist's items as fields to type straight into (Return adds an item under it, Backspace in
   an empty one takes it away, "Edit it all as text" for the rest), each with its dot (a thin ring to do, a full dot done and struck through), "What it
   became" as a hairline path (this scrap's dot, then a ring per answer from `ui/logic/became.mjs`, the chosen ones full
   with a bold name), then the ring buttons: Pin, Page (turns it into a page in place; handoff 21), Attach, Move, Archive (Restore), Bin. **One way to close**
   (2026-12-07, handoff item 8C): no Done button and no "Where is it now?" box; picking a phase only marks it. Archive's
   popup asks "What did it become?" (rings, a full dot in the shelf color once ticked), "Where did it go?" (one line)
   and "Add a file" (an ink-edged chip with the paperclip; picked files as pills). **Where the answers are written:**
   the rings to `became:`, where it went to `filed_note:` (the one place for it from now on), the file to `files:`.
   `became_note:` is no longer written; an old one shows, as written, under "Where it went" with `filed_note:`.
3. **Page.** The same, with the thick ring; body 16px on 25px lines; no Page ring (it is one already). While writing, the
   plain writing tools sit over the words as one ink icon each (H, two bullets, a ticked box, a bold B, a slanted I; their
   names on hover and for touch readers; Starky 2026-12-21: "icons for each, not words"; they only type markdown,
   `ui/logic/write-tools.mjs`). The composer shows the same row between its title and body while Page is on, and the words grow with the page so the whole sheet scrolls as one, comfortable
   past 2,000 words. **A regular note and points have Bullet alone** (Starky, 2026-12-27: "bullet point should be there for
   regular notes"), at the right of the Next phase line so the writing starts as high as before, and are written as they
   look, like a page. Their cards show bullets as dots, in order with the writing between them. Every kind grows into a page, Points and checklists included, keeping what it became.
   **Take it to a new note or page** (handoff 24, Starky 2026-12-21): highlighting words in an open note or page (its
   words, a checklist item or a log update) shows a small plus (`.take-plus`, a 36px second action with the plus icon)
   just past them; on the phone it sits under the words so the phone's own Copy and Paste stay clear, and it never takes
   the press that starts a highlight. Its popup asks "Take this to a new" with Note and Page as big choices and Cancel.
   The new one has just those words and lands where the old one lives (the same project, so its current stage, or the
   main wall); the old one keeps its words and nothing links the two. Then the highlight lets go and the line at the
   bottom says "Made a note" / "Made a page" with Open and Undo. Logic `ui/logic/take.mjs`, wiring
   `ui/components/take-plus.js` (loaded when a note opens).
4. **Routes.** Per shelf, its archived dots in a row (notes checked off before 2026-12-07 count as archived; a note that
   became nothing goes to "Put away"); one 1px line from the end of the row to each ring on the right its
   notes went to (one per note was a tangle at 600+, Starky 2026-12-06), the count in the ring and the name over it. "12 archived since 1 November", then the latest few.
5. **Options.** Shelves with their ring and count; "In step with your Mac" as two dots joined by a line (a dashed line
   and an empty ring while they are not); the key to the dots. (Bringing in Google Keep was taken out once his notes were in, 2026-12-06.)
6. **Mac window.** His windowed frame (taste.md): the app's own bar with four small rings at the top left (close, hide,
   compact with his arrow-into-box glyph, full screen), a 1px ink edge all round, two columns: the rings, the shelves and the halftone,
   then the wall of cards. Pressing a ring or a shelf shows only its cards (the shelf's row on a chartreuse block, "Only
   Video. Show every shelf" above them); pressing it again shows them all.

## Typing space first (handoff 28, Starky 2026-12-21; mockups 21 and 22 of `typing-space-2026-12-21`)

"can we prioritize typing space on the app?" ... "they should default to ON and just be less obtrusive but then you can
hide them." Styles in `ui/styles/typing.css`, loaded once the wall is up (`ui/pages/notebook.js` adds it on `load`), so it never holds up the first paint.

- **Mac, any open page** (docked or the popup): its buttons sit on its top line, right side, as 30px rings in the built
  order (Pin, Attach, Update, Project, Share, More; More's row takes the same place), their names on hover (`title`) and
  to screen readers; the labelled row at the foot is gone. The shelf stays at the left of that line (a docked page drops
  the project caption: its head already names it). The writing keeps a 720px line width in the middle of a wide sheet.
  Color still opens at the foot. iPad keeps the labelled row (no hover there).
- **Mac, a project's notebook with a page docked:** Pages (204 to 240px) and Stages (226 to 290px, growing with
  the window once the writing has its 420px) are on by default, without boxes: a 35% ink divider, 16px names, the open page a white row with a chartreuse left edge. Each has a small sidebar ring
  at its top (`data-side`); pressed, that side hides and the writing takes its room, and the same ring waits at that end
  of the page's top line (`.side-show`). Kept per project on the device (`stkrs-sidebars-<id>`: `pages`, `stages`).
  The project head is one slim line (about 48px, no "Project" caption); the stage head is the Pages list's
  small caption.
- **Narrow windows:** the writing needs 420px (`WRITING_ROOM`, `dockFits` / `stagesFit` in `ui/logic/notebook.mjs`).
  Stages step aside first when they would squeeze it; with no room even then, a page opens over the window.
- **Phone, a page while the keyboard is up:** one slim line (48px): back, the page's name in small mono, and Done (a
  second action, which puts the keyboard away). The phase path, the Writing / Log tabs and the rings come back on Done or
  when the keyboard goes down. The writing tools stay.

## One family of buttons (handoff 19, mockup 13-buttons)

Every pressable thing is one of six kinds, drawn once in `ui/styles/base.css` (THE BUTTON FAMILY) and nowhere else.
`tests/e2e/button-family.spec.mjs` opens every screen and popup on both looks and fails on a pill-shaped button, an
underlined action, or a "Not now" / "Cancel" that looks different from the others.

1. **Main action** `.b-main`: solid chartreuse, radius 8, 48 high, ink 700 15px. One per screen, sheet or popup.
2. **Second action** `.b-second`: the same block in paper with a 1px ink edge. Every way out, and every other action
   that has words. Beside the main action at its height (`.b-row`, `.ask-buttons`); the main one takes the spare width.
3. **Ring** `.ring-btn`: 44px circle, 1.5px ink, one line icon (words, when there are any, sit beside or under it).
4. **Choice** `.b-choice`: white, 1px ink, radius 8, 36 high (44 to press), 500; chartreuse and bold once picked.
5. **Switch**: quiet capitals, chartreuse behind the open one (`.tab`, `.nb-tab`, `.b-switch`).
6. **Link**: underlined words that go to another page or note (an `<a>`, or `.b-link`). Never an action.

**Every button, by screen** (phone and Mac alike unless it says):
- **Top bar:** STKRS, Wall / Routes (switch); search, Options, the Mac sidebar button (rings); the windowed-mode bar's
  four window buttons keep their own rule (taste.md).
- **Main wall:** shelf rings (rings, a choice of shelf); the Mac shelf list (choice rows); the green bar at rest and its
  plus (main action and ring); a card's title (opens the note: link, underlined only on hover), its pin ring and page
  plus (rings); Earlier rows (links); Projects folders (open: link), New project (ring); "Pair it with your Mac" and
  "Back to the wall" (second actions).
- **The open green box:** X (ring), Checklist / Page (switch), Save (main action, drawn in ink because the box itself is
  chartreuse), the paperclip (ring), a picked file's x (ring-sized press).
- **A note or page:** back (ring), the shelf name (opens Move: a quiet chooser, never underlined), the kind dot (ring),
  Pin / Attach / Update (every page) / Project / Share / More; More turns the same row (same height, no
  border or heading; Starky 2026-12-21) into Page / Move / Archive / Bin / Color and a Close X where More was
  (handoff 23, Starky 2026-12-21: "move the 'move' button into the settings button and make 'project' where move was";
  an open note has no sliders ring, so More, its settings, holds Move; the shelf name at the top opens Move too)
  (rings with words under them), Bin's armed "Sure?" (ring,
  crimson); checklist ticks (rings); "N done" and "Edit it all as text" folds (switch capitals); writing tools
  Heading / Bullet / Checkbox / Bold / Italic (40px icon squares, ink, band on hover); Writing / Log (switch); the phase path's dots (links)
  and its Next phase ring (ring); phase picks (choices); "Keep it here" (main) and "Give the shoot its own page" (second);
  a kept phase's dot on the path (link, asks); "Take off Video" (main) and "Keep it" (second);
  the stage offer's "Start Shoot stage" (main) and "Not now" (second); a log update's x and the bar's clip and plus
  (rings); a file's name (link) and Remove (second); Usual size (second).
- **Move:** stage, shelf, kind and project rows (choices as
  list rows with their dot); "Let STKRS sort it again" and "Back on the main wall" (second actions).
- **Every ask has a way out** (handoff 25, Starky 2026-12-21: "i had to esc. out of there with no cancel button"; rule in
  `Claude Brain/taste.md`): nothing that opens over the screen relies on Esc or a press outside alone. Popups (every
  `ask()`: New project, Rename, Archive, Delete, Make this a project, captions, Share): "Not now"; Name its stages, New stage, Rename and Delete stage, Take this to a new: "Cancel". The phase
  ask in a note: "Cancel" (a page offers only "New page for the X" + Cancel; a sticker Keep it here / its own page +
  Cancel; "A full page" is never offered on a page). The stage offer: "Not now". Move and the four kinds: "Cancel" at
  their foot (`.way-out`). Color: "Close". More: "Close". Options: "Close" at the foot. How it works: "Got it". Project
  settings and the held card's options: "Not now". The weekly review: "Finish the review". Guarded by
  `tests/unit/way-out.test.mjs` and `tests/e2e/way-out.spec.mjs`.
- **Popups** (`ui/components/ask.js`): the main action (main) and Not now / Cancel (second); names you have used
  (choices); Archive's became rings (rings); "Add a file" (second); a chip's x (ring-sized press); Share's PDF / Card /
  Link (choices, big, with a line under each).
- **Project:** back and settings (rings); its name (pressing it renames, Starky 2026-12-21); Wall / Notebook / Stages
  (switch); the stage line's dots (links), its name on the phone (link to Stages) and its plus (ring); "Only <stage>" while all stages show (second); the "Where it started" tag (one press, the whole tag); in the notebook, New page (ring with words) and its pages and stickers (links).
- **Project settings:** wall colors (choices with a small color dot); "Archive project" / "Restore project" and "Delete
  project" side by side (second actions); Save (main) and Not now (second). Delete project (Starky 2026-12-21) asks first:
  "Keep its stickers" (back on the main wall) or "Delete its stickers too" (big choices), the second asking once more.
- **Press and hold** (`ui/pages/hold-menu.js`, Starky 2026-12-16): holding a card or folder still for half a second (or
  right-clicking it on the Mac) gives it a 3px ink outline and opens its options, a popup in the middle on the Mac and a
  sheet from the foot on the phone: Color (choices with a small color dot: Shelf and the papers for a sticker, the wall
  colors for a folder); Open, Rename (folders only), Move (stickers only, 2026-12-21: opens the note on its Move choices and closes it
  once moved), Pin / Unpin (stickers only), Archive / Restore and Delete (second actions, Delete's words
  crimson); Not now (second). Delete always asks in the popup; a folder's Delete is Delete project (keep its stickers, or delete them too).
- **Stages panel:** a row of the switch (one press, the whole row) with Go to, Rename and Delete drawn as second actions;
  New stage and Another stage (ring with words); the update bar's clip and plus (rings); what is in a stage (links).
- **Name its stages:** names he has used (choices); Start project (main); Cancel and Skip (second actions).
- **Weekly review** (`ui/pages/review.js`): the weekly popup's One by one / All in a list (choices, big) and Not this
  week (second); in the sheet One by one / All in a list (switch), Archive and "Archive N ticked" (main), Pin it (Starky, 2026-12-22), Keep it, Delete,
  Back, Open the note, Next, Open, Bring it back, Undo, Tick all and Finish the review (second); a note's tick (ring);
  the bar on the wall while he steps out: Back to the review (main) and Finish (second).
- **Options and How it works:** How STKRS works, Open the archive, Review old notes now, Sync now, Unpair this phone, Copy the link, Make a
  phone key, Show the folder in Finder, Got it (second actions); back (ring).
- **The toast:** Undo (second action).
- **Routes:** each route row (link to its note).

## The icon and the menu bar

Icon D: three overlapping dots (paper, ink, violet) on the jot bar's green #E2E600, printed over each other, the middle
one cut like a checklist (`ui/icon.svg`, `mac/Glyph.swift`, and at the top of the Mac's wall `ui/logic/logo.mjs`;
`node tools/icon-png.mjs` redraws the phone's PNGs). PR 65's seven-ring icon was a mix-up and is undone (2026-12-12). No ink edge round it (Starky, 2026-12-02); checked at 16, 32, 64 and 128px. The menu bar shows a full dot and a list's half dot; a small dot appears above them when sync has
trouble.

**The word is note** (Starky, 2026-12-24). On screen a thing he keeps is a note, and a long one a page. "Scrap" (the code and
the files' folder) and "sticker" (older words in this document) are never shown.
