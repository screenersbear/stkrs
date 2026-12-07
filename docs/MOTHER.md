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
  line). App Hub shows it too.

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
She should also leave `project:` alone (the project a note is in: the id of another file in the folder, one with
`kind: project`, whose title is the project's name and whose words are its description; it also has `wall_color:`).
She should also leave `place:` alone: it is where Starky dragged the note on his wall (a number, higher is nearer
the top; empty when he never moved it), and `grew_from:`, which on a page made by Grow names the note it grew from.

Building that reading on Mother's side is a separate change in shakusky-brain; it is noted in her handoff.

## Scanned notebooks

A scanned page goes to Mother as usual. When she turns it into text she can drop it in `scraps/` as a new file (any id
in the form `YYYYMMDD-HHMMSS-abcd`, `from: mac`, `sorted_by: mother`). It shows up on the wall like any other scrap.
