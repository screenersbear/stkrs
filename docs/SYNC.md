# How the phone, the Mac and the PC stay in step

The goal (handoff): a thought typed on the phone is on the Mac in seconds, with nothing to tap, while the app itself is
served from a public repo and the notes stay private.

## The pieces

- **The private sync repo** `screenersbear/rounds-data`, the one repo all his apps sync through (Starky, 2026-12-03;
  until then STKRS had its own, `stkrs-scraps`). One file per scrap, `stkrs/scraps/<first words> <id>.md` (or `<id>.md` for
  the ones made before 6 December 2026); the id always ends the name, and a name never changes once written (the phone
  remembers each file's path from GitHub's list). Nobody else can
  read it. It is the meeting point.
- **The phone** (GitHub Pages, `ui/data/phone-store.js` + `ui/data/github.js`). A scrap is saved on the phone first
  (IndexedDB: instant, works offline), then sent to the notes repo through GitHub's contents API a quarter second
  later. While the app is open it looks for the Mac's changes every 4 seconds, easing to 30 when nothing moves; a look
  that finds nothing new is answered "not modified" (an ETag), which costs nothing against GitHub's limits.
- **The Mac** (`engine/sync.mjs`). `~/Documents/STKRS` is a git copy of only the `stkrs` folder of that repo (a sparse,
  partial clone: the other apps' files and photos are never downloaded). Every 4 seconds (easing to
  8) the engine asks GitHub whether `main` moved (`git ls-remote`, tiny), pulls when it did, and commits and pushes
  whatever changed in `scraps/`. A save in the window pokes it at once. git signs in through `gh` (`gh auth setup-git`),
  so there is no password on the Mac.

- **The PC** (Starky, 2026-12-15). Exactly the Mac's way: `Documents\STKRS` is the same sparse, partial clone, and the
  same engine runs the same beat (`windows/install.ps1` sets it up; `bin/stkrs-keeper.mjs` keeps it running). git signs
  in through `gh` for that folder only (a credential helper in its own `.git/config`), notes are kept with plain LF line
  ends (`core.autocrlf=false`), so the files are byte for byte the Mac's. Its commits say "From the PC". Three
  computers syncing through one repo is the same as two: each one pulls, merges (below) and pushes.

## Photos and files

A note's photos and files (`ui/logic/attachments.mjs`) are kept in `stkrs/files/` of the same private repo, named
`<note id>-<number>-<their own name, made safe>`, and listed in the note's `files:` header line. The Mac commits and
pushes them with the notes, and pulls the phone's. The phone keeps each one in its own storage at once (so it shows
straight away and works offline), sends it before the note that names it, and fetches a Mac file the first time it is
shown. A photo is made a JPEG of at most 2000px on its long side before it is kept; any file is 20 MB at most. Taking a
file off a note leaves the file itself in the folder, so nothing is lost.

## Pairing (once)

The phone needs a key that can reach only the notes repo:

1. Mac > Options > **Make a phone key on GitHub** opens GitHub's fine-grained token page, filled in: name "STKRS
   phone", only `rounds-data`, Contents read and write (a key he already made for it, for his other apps, works too), no expiry. He presses Generate and copies it.
2. He pastes it into Options. The engine checks it against GitHub (the repo must be private and the key must be able
   to write) and shows a code and a link. The key is never stored on the Mac.
3. The phone scans the code (or opens the link). The key travels in the link's `#` part, which browsers never send to
   any server, and is kept in the phone's own storage. On the Home Screen app the link is wiped from the address.

The key opens only that one private repo. If the phone is lost, delete the key on GitHub and pair again.

## When both sides changed the same scrap

The newer change wins, and the older words come back as a new scrap of their own ("The other copy said..."), so no
words are ever lost (`ui/logic/merge.mjs`). Scraps have unique time-based ids, so two new scraps never collide.

Every save says which copy it started from (`ui/data/notes.js`), also from a popup or the wall, so a newer copy that came
in meanwhile is never written over without being kept. A delete is a change too: the note's file gets a `binned:` line
and is taken out of the folder only 30 days later, or when he empties the Bin.

## What is never sent anywhere public

The public repo and GitHub Pages hold code only. Scraps go phone -> private repo -> Mac, and nowhere else. Mother is
told only counts and "a scrap from the Video shelf became a video", never the words (docs/MOTHER.md).
