# STKRS

(Its first name was Bandwagon; since 2 December 2026 it is STKRS everywhere.)

One place for loose thoughts. Every note is a dot (a line, points, a checklist, a page) and can grow into a full page. It sorts
itself onto a shelf, remembers what it turned into (a shoot, a video, a newsletter, a client job), and gets checked off
once it has moved on. It replaces Google Keep and OneNote for loose ideas.

- **The dots.** The color is the shelf (Clients & calls crimson, Shoots & looks tangerine, Video cobalt, Writing green,
  Apps ink, Lists & errands mango, Ideas teal). The cut is the kind: a line is a full dot, points a ring with a dot in it,
  a checklist a half dot, a page a thick ring. A pinned note has one ink hairline through it. The shelf's name is always written beside it too.
- **The wall.** On top, one ring per shelf, each filled to a set level in a wave, for the look (press one to
  see only that shelf). Then the green jot bar ("What's loose?", Return keeps it and sorts it; turn on Checklist beside it
  and every line, the first too, gets a ring and becomes a thing to tick (Backspace never takes a ring; on an empty line it goes back up), Command-Return keeps it; bullets make points),
  then his projects as folders in their own row (New project always ends it; with more than five, the four newest and a button for the rest), then "Loose · last 2 weeks" as whole
  cards washed in their shelf color (pinned first, then the most recently changed; the pin in each card's corner pins or unpins it without opening it), packed into columns like Keep,
  then "Earlier" as one-line rows (by month once there are more than 24; the newest open), and the key to the dots. A long checklist that is nearly done (10 or more items, 90%
  ticked) is one line with a thin bar. Picking a shelf names it big above its notes, with All shelves to clear it.
  Nothing is dragged (Starky, 2026-12-08). A checklist ticks in the open note. On the Mac: the rings, the shelves and a halftone on the left (a shelf shows only its
  cards), the cards on the right with their number and day, and a note opens over them. Search matches sit on the green, archived notes under their own heading.
- **Titles.** The green box asks for the title first, then the body; the title may stay empty. The title is kept in the header (`title:`, `ui/logic/titles.mjs`), his words stay below as
  he wrote them, and the open note has a box at the top to change it. Untitled notes are called by their first line.
- **A page's log.** Every page has one (Starky, 2026-12-24: "Always"): beside its writing on the Mac, behind the Log tab on
  the phone and in a notebook. Update in its row goes straight to it. Dated updates, newest first, each with
  words, photos and files (`ui/logic/page-log.mjs`, kept under `## Log` at the end of the page as `### 2026-12-07 09:12
  (-05:00)` headings, so any notes app reads it). Return keeps one, Shift-Return makes a new line; an update's words can
  be changed in place and Remove takes two presses. Page (turning a note into a page) writes "Started as a line" (or a checklist, points) and a picked phase writes "Next
  phase" (marked `· STKRS`, not counted). The card says "Page · 4 updates"; its small ring plus adds one from the wall.
- **Take it to a new note or page** (handoff 24, `ui/logic/take.mjs`). Highlighted words in an open note or page show a
  small plus; it asks "Take this to a new" Note or Page and keeps a new one with those words where the old one lives
  (same project, or the main wall). The old one keeps its words, and the new one has a small link back (`taken_from:`). The line after offers Open and Undo.
- **Typing space first** (handoff 28, `ui/styles/typing.css`). On the Mac a page's buttons are small rings on its top
  line and the writing keeps a 720px line width; in a project's notebook the Pages list and the Stages column each hide
  with their own ring (kept per project). On the phone a page keeps only back, its name and Done while typing.
- **Phone project updates** (handoff 27). Inside a project the phone's green box has Update after Checklist and Page:
  no title, Save keeps a project update in the stage he is on (a diamond in Stages). The Stages screen's bar opens it.
- **Projects.** A project holds notes that belong together (handoff 8A, `ui/logic/projects.mjs`). On the main wall it
  is a folder in the Projects row (handoff 9A), filled with a deeper step of its wall color: "Project", its name, its
  description (or the start of its first note), "5 notes · 2 pages" and, on the Mac, a dot per note; the most
  recently changed project first. Its notes leave the main wall and keep their shelf, kind, pin and order. Opening
  it shows the same wall on the project's light color, with a back button, its name and its settings (name,
  description, Mint, Butter, Mist, Peach or Lilac, and Archive, Move and Delete project); the jot bar reads
  "Add to this project". Made by the ring plus at the end of the row (it asks for a name, then its stages, and
  opens the empty project), or from a note or page by its Project ring (handoff 22; where Move was since handoff 23, Move is under More): the popup asks for the project's name first, then it makes the project, writes "Made into a project" in a page's
  log, and opens it, with Undo. The note stays where it was (handoff 26): the project starts with a luggage tag, "Where it
  started", that opens it (`started_from:` / `started_name:`), and the note says "Became a project" (`became_project:`).
  Projects made the older way (the note moved in, a row "<name> · now its own project" left behind) are turned into
  this by `node bin/where-it-started.mjs [--notes ~/Documents/STKRS] [--yes]`. In the files: the project is its own note file
  (`kind: project`, its title the name, its words the description, `wall_color:`), and each note in it says
  `project: <its id>`. A note whose project is gone shows on the main wall again.
  A project can sit inside another (`ui/logic/nest.mjs`), as deep as he likes: its folder shows on that project's wall,
  its own file has the same `project:` line, and Back goes up one.
- **The notebook.** Inside a project, the Wall / Notebook switch at the top shows it as a wall or as a notebook: its
  pinned pages first under "Pinned", then its pages (words, updates, date), then the notes that are not pages yet. Each project remembers its view. On
  the Mac the page opens beside the list and New page starts one; on the phone the jot bar starts a page.
- **Stages.** A project's stages are named places, planned when it starts ("Name its stages": one, all, or Skip) or added
  later (item 29). What is added lands in the stage he is on and stays there until it is moved, so he can go back and
  forth without anything changing. The stage line in the project's head shows "Stage 2 of 4", its name and a dot per
  stage; the Stages panel (the Mac: down the right; the phone: the Stages tab) is a switch between them, with Rename,
  Delete and New stage, over the log of the stage he is on; All stages shows the whole project in one run. Which stage
  he is on is kept per device. A page keeps its own log. Archive project, in its settings, puts it away whole, with Undo, and offers the
  note it started from too.
- **The shelf at the top** of an open note is a button: it opens Move, the shelves to put the note on.
- **An open note.** One quiet line at the top: a small dot (press it to change the kind) and what it is, where it came
  from and when. "Next phase" folded to one small line that opens a path of rings. Picking one asks, on small notes and pages alike (Starky, 2026-12-24: "Offer both on every page"): Keep it here (the
  idea stays one piece; a small note becomes a page in place and its log reads in parts, one per phase) or Give the
  shoot its own page (a page of its own joined to this one). In a project with a stage of that name STKRS offers to move the
  page there; a page of its own may also start that stage. A page shows its path as one line of dots instead: the pages
  of its thread, this page, and the "Next phase" ring; the log shows the whole thread. Then the words (a checklist's items are dots to tick, the done ones folded under them), and the ring
  buttons: Pin, Page (turns the note into a page where it is; none on a page), Attach, Move, Archive (Restore when archived), Bin (press twice). There is no
  Done button since 2026-12-07: Archive is the one way to close.
- **Photos and files.** The paperclip on the jot bar, or Attach in an open note, adds a photo or any file (20 MB at
  most; a photo is made a 2000px JPEG first). The note lists them in its header (`files:`), and they sit beside the notes
  in the private repo's `stkrs/files/` (on the Mac, `~/Documents/STKRS/stkrs/files`). Never in this public repo.
  A photo added to a note that already has words is offered a caption, one line under it on the card and in the note
  (a header line of its own, `caption_2:` for the second file; `ui/logic/captions.mjs`).
- **The archive, the one way to close** (handoff item 8C). Archive takes a note off the wall and keeps its file
  (`archived:` in its header). Its popup asks, all optional: "What did it become?" (the rings, written to `became:`),
  "Where did it go?" (one line, written to `filed_note:`) and "Add a file" (kept like any attachment, `files:`). The
  open note shows the answer under "Where it went", with an old note's `became_note:` (the retired "Where is it now?"
  box) as written. Notes checked off with the old Done button (`moved_on:`) count as archived. Options shows how many
  are in the archive and opens it on the wall, until Back to the wall. Restore brings any of them back.
- **The Bin** (2026-12-24, `ui/logic/bin.mjs`). A delete takes the note off the wall with a `binned:` line in its own file; the
  line at the bottom has Undo, and the Bin in Options puts it back for 30 days. Then it goes for good.
- **Words are never lost** (2026-12-24). The green box's draft keeps every letter and picked files; a title too long goes on in
  the note; an update not sent waits with its page; Command-Z works on a page (`ui/logic/undo-list.mjs`). A save that
  fails is held in the page's storage and tried again (`ui/data/held-saves.js`), and the sync line says so.
- **Asking first.** Anything that needs a yes asks in a popup in the middle of the screen (Page, Archive, a photo's caption). Bin turns to
  Sure? on the first press and moves the note to the Bin on the second.
- **Sharing** (Share on an open note). A page with a log first asks "What should go?": Page + log, Just the page or
  Just the log; a note with no log goes straight to how. Then PDF, Card (a picture, a set of them when it doesn't fit)
  or Link (the note packed into the address of `read.html`, a read-only copy). The log is headed LOG in the PDF and
  "Log" on the cards; a file named for just the log ends in "log" (`ui/logic/share-note.mjs`, `share-html.mjs`).
- **Routes.** Each shelf's archived dots (with the ones checked off before), one line from each shelf to each ring its notes went to, and the latest few. Archived projects have a row of their own.
- **Sorting.** Plain word rules (`ui/logic/sort.mjs`, the words in English and Spanish in `ui/logic/shelf-words.mjs`), no
  AI. The title and the first line count double. A shelf picked by you or by Mother is never moved again, and a word in two
  or more notes you moved to one shelf (and in none you moved elsewhere) counts for that shelf from then on.
- **The weekly review** (`ui/logic/review.mjs`). Once a week, and in Options: notes untouched for two weeks and projects
  untouched for a month, the twenty oldest at a time, one by one or in a list.
- **Finding.** Search takes in the wall, every project and the archive, and says where each note is. The first 60 show,
  the rest behind Show more.

## Where the notes live (and where they never go)

Every note is a plain markdown file in `~/Documents/STKRS/stkrs/scraps/`, the `stkrs` folder of his **private** sync
repo `screenersbear/rounds-data` (one repo for all his apps' syncing, Starky 2026-12-03). This repo (`stkrs`) is public and holds **code only**. No note is ever
committed here, and the reference pictures stay in Drive. How the phone and the Mac stay in step: [docs/SYNC.md](docs/SYNC.md).

The folder opens as it is in any markdown notes app: one `.md` file per note, named by its first words and its id
("Summoning sickness 20261205-100002-abcd.md"; notes from before 6 December 2026 are just "<id>.md"), standard YAML
front matter (a value that YAML would misread is quoted), and checkboxes as `- [ ]` / `- [x]`. A file's name is set once
and never changes, even when its words do. Nothing in the folder belongs to any notes app.

## On the Mac

Double-click `Setup.command` once. It:

1. Makes `~/Documents/STKRS` a private copy of the `stkrs` folder of `rounds-data` (any notes already there are copied in,
   and an older notes folder is kept beside it untouched).
2. Copies the engine and the screens to `~/Library/Application Support/stkrs/app` (moving any folders still under the first name, Bandwagon).
3. Builds `/Applications/STKRS.app` (and takes away the old `Bandwagon.app`), only when the Swift shell changed, signed with this Mac's own certificate.
4. Opens STKRS.

After that STKRS updates itself (Starky, 2026-12-17). Every five minutes it asks GitHub for `main`. When the app changed,
it waits until he has not touched STKRS for two minutes (half an hour with a note or the jot box open, and never while a
popup is waiting or picked photos are not kept yet), then runs this same Setup from its own copy of the code
(`~/Library/Application Support/stkrs/source`, never `~/Developer/stkrs`) and comes back as it was: closed, behind other
apps, or in front. However long it waits, the change stays ready. If a new version does not come up, the one before goes
back in, the menu bar says so, and the new one is tried again a day later. What it did is in `logs/update.log`.
Right after STKRS opens, before anything is pressed or typed, a newer version goes in at once. STKRS can only update
while it is open, so `logs/app.log` keeps each time it opened and quit, and why (Dec 23: it had closed overnight and
nothing said when). `logs/engine.log` is kept across restarts, and says once an hour why a ready update still waits.
A Setup run by hand from another branch lasts until that next look: STKRS follows `main`.

Control-Option-N from any app brings up the jot box. Closing the window leaves STKRS in the menu bar (it opens at
login and keeps syncing); Cmd-Q, Option-Q, the Dock's Quit or the menu bar's Quit STKRS quit it. You need the Command Line Tools (`swiftc`), Node 22 or newer, git, and `gh` signed in.

## On the PC

Open PowerShell (Start menu, type PowerShell), paste this line and press Enter:

```powershell
irm https://raw.githubusercontent.com/screenersbear/stkrs/main/windows/install.ps1 | iex
```

It installs git, Node and GitHub's `gh` with winget if they aren't there (winget may ask once to accept its terms),
asks you to sign in to GitHub in the browser once if `gh` isn't signed in, makes `Documents\STKRS` a private copy of the
same `stkrs` folder the Mac and the phone use, and adds STKRS to the Start menu, the desktop and the login items. Run
it again any time; it changes nothing that is already right.

STKRS on the PC is the same engine and page as on the Mac, in Edge's app window (no tabs, no address bar). At login it
starts with no window and keeps syncing while the PC is on. A small keeper (`bin/stkrs-keeper.mjs`) starts the engine
again if it stops, and every half hour fetches the newest STKRS from this repo, so a merged change reaches the PC with
nothing to run. A note typed there says "From your PC". On the taskbar it is STKRS with its own icon, not Edge
(`windows/taskbar.ps1` gives the window and the shortcuts STKRS's own app id), so pinning it pins STKRS. The Mac and the phone need nothing new.

## On the phone

Open https://screenersbear.github.io/stkrs/ and add it to the Home Screen. Pair it once: on the Mac, Options >
Make a phone key on GitHub, paste the key back, then scan the code with the phone (or open the link). After that every
scrap goes up by itself, with nothing to tap, and the Mac has it within seconds.

Updates come by themselves too: the build writes `version.txt`, and each time the Home Screen app comes back to the
front it checks it and reloads when a new build is live, unless a note is open or he is typing
(`ui/components/phone-update.js`).

The same link works on an iPad: it pairs the same way, and on a screen that size it takes the Mac's look (shelves on
the left in landscape), full screen.

Older iPads work too, back to iOS 12 (an iPad mini 3): the Pages build also writes `old/`, a copy of the code and
styles that Safari 12 can read (`tools/build-site.mjs`), and the page switches to it only where today's code cannot be
read. Nothing in `ui/` may need a Safari newer than 15 (`tests/unit/old-safari.test.mjs`).

## How it is put together

| Folder | What it holds |
| --- | --- |
| `mac/` | The Swift shell: window, small form, menu bar, Control-Option-N, login item. It starts the engine and shows its page. |
| `bin/stkrs-engine.mjs` | Starts the engine. `--demo` uses made-up scraps and writes, opens and sends nothing (tests and screenshots). Started by the app (`--app`) it always listens on 127.0.0.1:4386, so the page keeps its memory (How it works seen, Text size) between starts; if that port is busy it takes a free one. |
| `windows/` | The PC: the one-line install, the shortcut's start script and the icon. `bin/stkrs-keeper.mjs` keeps the engine running and up to date there. |
| `engine/` | The computer side (Mac and PC): the notes folder, the git beat that syncs it, Mother's connected folder, the little server. |
| `engine/logic/`, `ui/logic/` | Plain rules with no side effects: the scrap file format, sorting, what it became, merging, routes, pairing. 100% tested. |
| `ui/` | The page, the same on the Mac and the phone. `ui/data/` talks to the engine (Mac) or to GitHub (phone). |
| `tests/` | Unit tests (with real git in a temp folder), click-every-button, the jobs end to end, speed. |

`npm run test:quick` before a push; `npm run test:all` before a merge (see CLAUDE.md).
