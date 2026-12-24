# STKRS and Mother

Mother (shakusky-brain) is the home AI on the Mac. STKRS works without her and gets better with her.

## What STKRS gives Mother now

- **Its card**: `~/Library/Application Support/shakusky-brain/connected/stkrs/app.json` (who it is, where the notes
  are). Written only when Mother's connected folder exists.
- **Lessons**: `.../connected/stkrs/notes.jsonl`, one line each time a scrap becomes something, is archived (the one
  way to close since 2026-12-07: "He archived a scrap from the Video shelf once it became something."), or was checked off
  with the old Done button:
  "A scrap from the Video shelf became a video." Shelf and outcome only, never the words of a note.
- **Status**: `~/Library/Application Support/stkrs/status.json` (counts, last sync, any sync trouble, and one plain
  line).

## What Mother can do with the scraps (her side)

The notes themselves are plain markdown in `~/Documents/STKRS/stkrs/scraps/`, on this Mac. Mother may read them there to
file and link them into her Map, and to suggest prompts. To place a scrap on a shelf herself she rewrites only its
header lines:

```
shelf: Shoots & looks
sorted_by: mother
```

STKRS never moves a scrap that Mother (or Starky) placed. The engine commits her change and it reaches the phone on
the next beat. She should leave the words below `---` alone, and never send them off the Mac.
A file with a `binned:` line is in the Bin: he deleted it, and it goes for good 30 days after that time. She should skip it.
She should also leave `project:` alone (the project a note, or another project, is in: the id of another file in the folder, one with
`kind: project`, whose title is the project's name and whose words are its description; it also has `wall_color:`,
and since 2026-12-09 may have `stages:`, its stages as `Idea 2026-11-21T09:00:00.000Z; Mockups 2026-12-06T10:00:00.000Z`,
each a name then the moment it was made, first to last; that moment is the stage's identity, and stages planned
together are a millisecond apart; she leaves that line alone too). Since 2026-12-12 a project file's
words may end in a `## Log` like a page's (dated `###` updates, newest first, `· STKRS` on the app's own lines); the
description is the words above it. Until 2026-12-13 New stage wrote a "Next stage: Shoot" app line there; it no longer
does, and the app hides the old ones (the `stages:` line is the record of when each stage began). A project file with `archived:` set is
put away whole: its stickers keep their `project:` line and stay with it, off the main wall, though their own `archived:`
is empty.
She should also leave `place:` alone: it is where Starky once dragged the note on his wall (a number, higher is nearer
the top; empty when he never moved it; the wall no longer sorts by it since dragging went on 2026-12-08), and `grew_from:`, which on a page made by Grow names the note it grew from.

A page can be one of a thread (handoff 12, 2026-12-13): picking a Next phase on a page and pressing "New page for the
shoot" makes a new page in the same shelf and project. The new page says `came_from: <id of the first page>` and
`came_as: shoot` (the phase, as stored in `became`); the first page lists the pages made from it in
`became_pages: <id>, <id>`. Nothing is copied or moved between them: each page keeps its own log. A thread can run on
(idea, shoot, video). Mother may read these lines; she should leave them as they are.

Phases kept here (handoff 20, 2026-12-13): "Keep it here" on a Next phase keeps the idea in one file. A small note turns
into a page in place (`kind: page`, same id, writing untouched) and the phase goes into `became` as before. Its page's
`## Log` gains plain dated app lines: `### 2026-12-13 09:00 (-05:00) · STKRS` then `Next phase: a newsletter` where that
phase's part starts, and `Started as a line: <first line>` dated the day the note was made. STKRS reads the log in parts
from these lines (each update belongs to the phase current when it was written). Taking a phase off removes its
`Next phase:` line and the word from `became`. Mother may read these lines; she should leave them as they are.

**Stages are places since 2026-12-23** (item 29; before, a stage was a stretch of time). Every note or page added to a
project says the stage it is in: `stage: Creation 2026-12-13T03:00:00.000Z`, the stage's name and moment as in the
project's `stages:` line. It sits there whatever its date until he moves it, and a page's updates go with the page. A
project's own update ends with a last line of the same kind, `· in Creation 2026-12-13T03:00:00.000Z`, which is not part
of its words. Notes and updates from before that say nothing, and sit where their date falls among the stages. A project
with no `stages:` line has one stage, "Started", from the day it was made. STKRS rewrites the lines when a stage is
renamed or deleted, and takes a note's off when it leaves the project. Mother should leave them all as they are.

Building that reading on Mother's side is a separate change in shakusky-brain; it is noted in her handoff.

## Notes Mother writes for him (Dec 8, Mother's Build 106)

When Starky asks her in her chat ("put my recent shoot concepts into a note in STKRS"), Mother adds one new scrap: a
`kind: points` note of his own words, each point with where it came from, ending with a line saying she wrote it and
from what. Its header says `from: mother` and `sorted_by: mother`, with every header line STKRS writes, so STKRS reads
and writes it back unchanged. The card shows "by Mother", and the open note "Written by Mother". She only ever adds a
new file (an id never used, named "<its title> <id>.md"), written whole; she never changes, moves or deletes one of
his. Nothing from texts, DMs, contracts or other private things goes in.

## Scanned notebooks

A scanned page goes to Mother as usual. When she turns it into text she can drop it in `scraps/` as a new file (any id
in the form `YYYYMMDD-HHMMSS-abcd`, `from: mac`, `sorted_by: mother`). It shows up on the wall like any other scrap.
