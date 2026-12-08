# How STKRS looks: Dots

Starky's pick, 2026-12-02, from three directions, after turning down the sticker look ("the aesthetic is NOT working")
and a mix of stickers with dots ("go back to the original dots"). It comes from two references he keeps: the Walter
Marti-Süess 1960 card (coloured dots, thin diagonal strokes, tiny corner text, big empty paper) and a grid of split
circles (one circle, many cuts). The mockups are in his Drive (`Claude/loose-thoughts-mockups/dots-2026-12-02/`); none
are copied here.

**Rings, halftone and the green bar** (Starky, 2026-12-05: "perfect, ship it", after saying the wall "still feels
plain"; mockups in `Claude/loose-thoughts-mockups/cover-2026-12-05/`). The dot field became one ring per shelf, a
halftone rises from the bottom, and the jot line became a solid chartreuse bar. Turned down on the way, not to come
back: a giant count, dots printed over each other or over a number, one dot per note that multiplies, a grey wall
behind the cards, a big dot cropped at each card's corner.

## The idea: every scrap is a dot

- **Colour is the shelf** (`ui/logic/dots.mjs`): Clients & calls crimson `#A1062A`, Shoots & looks tangerine `#FF8A3D`,
  Video violet `#6B3FD9` (cobalt until 2026-12-06, to match icon D), Writing print green `#13803F`, Apps ink `#313D45`, Lists & errands mango `#F6CF3A`, Ideas teal
  `#57BDA2` (the softer two from the rings mockup, 2026-12-05). A shelf he or Mother named is slate `#6B7780`.
- **The cut is the kind**: a line is a full dot; points a thin ring (12% of the size) with a small full dot in the middle
  (42% of the radius); a checklist a thin ring with its left half filled; a page a thick ring (28%). The stored words are
  `note`, `points`, `list` (a checklist; the old word stays so older scraps load) and `page`. Mango's thin ring is drawn a step darker (`#E0B520`) so it reads on a phone, never with an outline.
- **Pinned**: one 1px ink hairline at 45 degrees through the dot, running past it on both sides.
- **Colour is never the only signal**: the shelf's name is always written beside it, and a card's foot says "2 of 5 done",
  "4 points", "to a shoot", "412 words", "today". Every card has words for VoiceOver ("Kit. a checklist, Video, pinned,
  1 of 2 done").
- Nothing prints over anything: rings touch but never overlap.
- **Ticked items fold away** (Starky, 2026-12-06): a card shows only what is left to do (its foot still says "2 of 5
  done"). In an open checklist the ticked items sit under the list in a closed group, "2 done" in quiet grey; a press opens
  it, and it stays open while the note is open. The file keeps every line where he wrote it.

## The rings (`ui/logic/rings.mjs`)

- One ring per shelf, always all of them, in his order (Clients & calls, Shoots & looks, Video, Writing, Apps, Lists &
  errands, Ideas), then any shelf he or Mother added, A to Z, in slate. No total number anywhere.
- A ring is outlined in its shelf's colour (about 4.5% of its width, never under 3px) and filled flat from the bottom to a
  set level, a wave for the look (Starky, 2026-12-07): 30, 45, 60, 75, 60, 45, 30% across his seven, fullest in the
  middle row of the Mac's cluster; an added shelf starts the wave again. The fills never follow the counts.
- Each ring is a button: it shows only that shelf, and again shows all. It says "Lists and errands, 3 of 4 loose".
- Mac: a centred cluster at the top of the left column, 98px rings 6px apart in rows of 2, 3, 2 (more shelves add rows
  of up to 3, each row as close under the last as it can sit without touching). Under it the shelf list: every shelf,
  a 16px ring with the same fill, the name, a two-digit count in small mono ("03"); empty shelves in grey words.
- Phone, and a Mac window narrower than 900px: one row across the top, 46px rings evenly spaced; past seven they shrink
  (36px at the least), then wrap. No shelf list.

## The halftone

- A grid of dots 13px apart, strongest at the bottom edge and fading to nothing going up, coloured by a bottom-to-top
  blend of the colours of the shelves in use (the last in his order at the bottom). CSS masks only, no image, hidden from
  screen readers, never behind words. None when nothing is loose.
- Mac: what is left at the foot of the left column under the shelf list, 40 to 200px. Phone: about 150px at the foot of
  the wall, after the key.

## Chartreuse, the one accent

- `#E2E600`, used like a highlighter: always a block behind ink words, never a line, never words on white, never a shelf
  colour. It sits behind the open tab's word (Wall or Routes), the shelf he filtered to (the row on the Mac; a small
  block under the ring on the phone), the words he searched for inside the cards (`ui/logic/highlight.mjs`), and the card
  he is dragging.

## The frame

- The Mac draws the page a size up (1.2 times, 1.35 on a screen wider than 2000 points; View > Bigger Text, Smaller
  Text, Usual Size change it and it is kept), because it is read from further back than a phone (`mac/TextSize.swift`).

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
   become boxes when it is kept. Then **whole notes as cards** (Starky, 2026-12-02), "Pinned" first, then "Loose", under small
   grey capital headings, never shelf headings. A card: white `#FFFFFF`, a 1px ink edge, 10px corners, 12px padding, 14px
   gaps on the phone and 18px on the Mac (room for the routes, and no more: Starky, 2026-12-06), no shadow, tint or tilt. Top to bottom: a 14px dot (with its hairline if pinned) and the shelf name in small grey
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
   **Routes on the wall** (Starky, 2026-12-06, `ui/logic/wall-routes.mjs`): Grow keeps the note and makes a new page
   beside it with the note's words (`ui/logic/grow.mjs`; the page's `grew_from:` names the note; Undo throws the page
   away). While both cards are on the wall a dotted ink line joins them: #313D45, 1.5px, round dots (dash 1, gap 5),
   with a 7px solid ink dot where it meets each card's side, level with the shelf dot. It runs only through the gaps
   between cards, with square corners, never over a card; when there is no way through, nothing is drawn. Drawn again,
   without animation, after a drag, a filter, a search or a change of width; hidden while a card is being dragged; never
   pressable. **Photos and files** (2026-12-06, `ui/styles/files.css`): a card shows its first photo in a fixed 4:3 box
   (6px corners, the faux white behind it while it loads, so the wall never jumps) and names its other files in one grey
   line with a thin ring; the open note shows every photo whole and every file as an underlined name, each with a quiet
   REMOVE. **Titles and the shelf** (2026-12-07): his own title sits at the top of the open note in a borderless box set
   like the note's title (24px phone, 21px Mac, 600), "Add a title" in grey when empty; on the card it is the title and
   every line of his words shows under it (a titled short note is never set as a poster). The shelf's name at the top
   of an open note is a button (its dot, its name, a small hairline chevron) that opens Move at the top of the note.
   **A page's log** (handoff 8B, mockup 03, `ui/styles/log.css`): on a wide Mac window the page and its log sit in two
   columns (the log 340px, a 1px ink rule at its left, sticky); in the small window and on the phone it stacks under the
   writing. "Add an update" is a chartreuse bar with the clip and a ring plus; each update hangs on one hairline with a
   hollow ring, its date in mono caps ("7 DEC · 9:12"), the words, photos whole and files as ink chips, then a quiet
   REMOVE (red Sure? on the first press). The app's own lines sit on a solid dot with no Remove. A page's card has a
   small ring plus in its bottom right corner that opens the same bar on the card.
   **Projects** (handoff 8A, mockups 01 and 02, `ui/styles/projects.css`): a project card is a white card like the others
   with "PROJECT" and a hairline stack mark at the top, its name as the title, its description in grey, then "6 stickers"
   and a small dot per sticker in its shelf colour and cut; a second 1px ink edge sits 4-5px behind it (hard and flat).
   Inside, the band stays faux white: on the phone the project head (back ring, "PROJECT" over the name, settings ring)
   takes the top bar's place; on the Mac it sits over the jot bar. The wall below is the project's light colour (Mint
   #E9F3EA, Butter #FBF3D0, Mist #E8EEF4, Peach #FBE9DD, Lilac #EEEAF4), down to the bottom of the phone. Settings is a
   sheet at the foot of the phone and a popup on the Mac; the chosen swatch has a 3px ink ring and its name in bold ink.
   Drag to bunch: 0.45s over most of a card (all but a thin band at its edges; Starky, 2026-12-08: the card used to slide
   away), that card stays still and gets the second edge, a 6px chartreuse block around
   it and a small chartreuse "Make a project" (or "Add to <name>") label; over a card's edges the cards make room
   only after a 0.45s pause on that band (or at once on letting go there), so cards passed over never move.
   **Captions** (2026-12-07): a photo added to a note that already has words is offered a caption in the popup,
   the photo shown above the question; the caption is one grey line under the card's photo and a box under the photo in
   the open note (no border, an ink line while typing, Return keeps it). The jot bar has a paperclip (no ring) before Checklist; picked files wait under the bar as white pills with an
   ink edge. With Attach the open note has seven buttons: on a narrow screen they sit in two rows of four. A grown page's foot says "Page · grew from a note"; any other page's, "Page · 201 words". Turned down:
   round cards, ovals, cards overlapping, a wide pinned card, tilted cards.
   **Moving cards** (`ui/pages/drag.js`, `ui/logic/order.mjs`): drag a card and the others slide out of its way (0.2s,
   calm, no bounce, none with reduced motion) while it floats on a hard-edged chartreuse block. Mouse: it lifts after a
   few pixels. Phone: press and hold a quarter second, so a swipe still scrolls. Keyboard: the arrow keys on a focused
   card. Pinned cards move among the pinned, loose among the loose; with a shelf shown, only those cards. The order is
   kept in each note's own `place:` line (only the moved card's changes, so it syncs as one change); a card never moved
   sits by the moment it was made, so new notes land at the top and editing one never makes it jump.
2. **Open scrap.** It opens over the wall (the whole screen on a phone, a 440px panel from the right on the Mac). A 96px
   dot (76px on the Mac) with small words beside it (kind, progress, where it came from, the date). Pressing the dot
   shows the four kinds, each with its dot and name, the one it is now in bold; picking one changes it (points to a
   checklist adds empty ticks, a checklist to points drops them, the words stay). A card pressed on the Mac opens with the cursor already in its words (in Add an item on a checklist), ready to type.
   The title 26px 600, a checklist's items as fields to type straight into (Return adds an item under it, Backspace in
   an empty one takes it away, "Edit it all as text" for the rest), each with its dot (a thin ring to do, a full dot done and struck through), "What it
   became" as a hairline path (this scrap's dot, then a ring per answer from `ui/logic/became.mjs`, the chosen ones full
   with a bold name), then the ring buttons: Pin, Grow (a new page beside it), Attach, Move, Archive (Restore), Bin. **One way to close**
   (2026-12-07, handoff item 8C): no Done button and no "Where is it now?" box; picking a phase only marks it. Archive's
   popup asks "What did it become?" (rings, a full dot in the shelf colour once ticked), "Where did it go?" (one line)
   and "Add a file" (an ink-edged chip with the paperclip; picked files as pills). **Where the answers are written:**
   the rings to `became:`, where it went to `filed_note:` (the one place for it from now on), the file to `files:`.
   `became_note:` is no longer written; an old one shows, as written, under "Where it went" with `filed_note:`.
3. **Page.** The same, with the thick ring; body 16px on 25px lines; Grow reads Read (and Write while reading). While writing, the
   plain writing tools sit over the words as quiet capitals (Heading, Bullet, Checkbox, Bold, Italic; they only type
   markdown, `ui/logic/write-tools.mjs`), and the words grow with the page so the whole sheet scrolls as one, comfortable
   past 2,000 words. Every kind grows into a page, Points and checklists included, keeping what it became.
4. **Routes.** Per shelf, its archived dots in a row (notes checked off before 2026-12-07 count as archived; a note that
   became nothing goes to "Put away"); one 1px line from the end of the row to each ring on the right its
   notes went to (one per note was a tangle at 600+, Starky 2026-12-06), the count in the ring and the name over it. "12 archived since 1 November", then the latest few.
5. **Options.** Shelves with their ring and count; "In step with your Mac" as two dots joined by a line (a dashed line
   and an empty ring while they are not); the key to the dots. (Bringing in Google Keep was taken out once his notes were in, 2026-12-06.)
6. **Mac window.** His windowed frame (taste.md): the app's own bar with four small rings at the top left (close, hide,
   compact with his arrow-into-box glyph, full screen), a 1px ink edge all round, two columns: the rings, the shelves and the halftone,
   then the wall of cards. Pressing a ring or a shelf shows only its cards (the shelf's row on a chartreuse block, "Only
   Video. Show every shelf" above them); pressing it again shows them all.

## The icon and the menu bar

Three overlapping dots on plain paper, printed over each other, the middle one cut like a checklist (`ui/icon.svg`,
`mac/Glyph.swift`). No ink edge round it (Starky, 2026-12-02); checked at 16, 32, 64 and 128px. The menu bar shows a full dot and a list's half dot; a small dot appears above them when sync has
trouble.
