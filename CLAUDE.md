# STKRS

Loose thoughts that grow into finished work: a Swift shell in `mac/`, a Node engine (no runtime dependencies) in
`engine/` and `bin/`, and one page in `ui/` that runs on the Mac (through the engine) and on the phone (GitHub Pages).
See README.md, docs/SYNC.md, docs/MOTHER.md and docs/DESIGN.md.

- **The name is STKRS everywhere** (Starky, 2026-12-02): the app, the repos (`screenersbear/stkrs`; the notes are in the
  `stkrs/` folder of his private one sync repo `screenersbear/rounds-data` since 2026-12-03), `~/Documents/STKRS`, `~/Library/Application Support/stkrs`, the Mother id
  `stkrs`. Its first name was Bandwagon: Setup moves the old folders once, and only the phone's private storage
  (`ui/data/idb.js`) keeps that name so the scraps already on his phone stay.

- **This repo is public and holds code only.** Never commit a note, a scrap, a pairing key, or the reference images.
  His notes live in the private repo `screenersbear/rounds-data` (`stkrs/scraps/`) and in `~/Documents/STKRS`. Test data is
  made up (`engine/demo.mjs`, the unit tests).
- One job per file, no file over 300 lines, written so a beginner can follow it.
- Logic goes in `engine/logic/` or `ui/logic/` (pure, 100% tested). Anything that touches the Mac goes in `engine/io/`.
- **STKRS runs on his Windows PC too** (Starky, 2026-12-15): the same engine and page, installed by `windows/install.ps1`
  and kept running and up to date by `bin/stkrs-keeper.mjs`. What differs between the two computers is only in
  `engine/logic/platform.mjs`; keep `engine/` free of Mac-only programs or paths outside it. The `windows` job in
  `safety-checks.yml` runs the install line on a real Windows runner against a made-up notes repo.
- Scraps are plain markdown with a small header (`ui/logic/scrap-format.mjs`). Keep the format readable by hand and by
  Mother; add header fields, never rename them.
- A shelf with `sorted_by: mother` or `you` is never moved by the rules.
- Free tools only: no paid services, no Vercel or Netlify, no AI calls from the app.
- `node bin/stkrs-engine.mjs --demo --port 4380` runs the page with made-up scraps (the browser tests use it).
  Each browser gets its own made-up world, so tests never change each other's scraps.
- Push after each finished change. Merge to main once the full checks pass. The Mac app then installs it by itself (`engine/update.mjs`,
  `bin/stkrs-updater.mjs`, README "On the Mac"). STKRS is not part of App Hub (Starky, 2026-12-15).

## Testing rules (from app-safety-kit)

1. Every function gets several unit tests: the normal case, the edge cases, and bad input.
2. Keep logic in exported functions inside the folders listed under "logic" in safety.config.json. Keep DOM wiring thin.
3. Never lower a number in safety.config.json, never add `.skip` / `.only`, never delete or weaken a test to make things
   pass, and never add files to "ignore" to dodge coverage. If a threshold seems wrong, stop and ask Starky.
4. While working, run only the unit tests for the files you changed. Then run `npm run test:quick` once before
   committing. (The pre-push check runs it again.) Without Playwright's own browsers, set
   `PW_CHROMIUM=/path/to/chromium` and the phone project borrows Chromium.
5. A change merges to `main` only when `npm audit --audit-level=high` and `npm run test:all` pass where you work.
   Steps that need a Mac (the Swift build) are checked the next time someone works on the Mac.
6. GitHub Actions runs the same checks as a second opinion. Public repo: every push, pull request and night (free),
   skipping notes-only pushes. Put `[skip ci]` in a commit that only changes workflow files or notes. If the account
   hits its limit, don't rerun (`Claude Brain/github-limits.md`). Never add a paid runner or step.
   `node tools/ci-status.mjs` shows the latest runs.
7. Don't split work across parallel agents or worktrees unless Starky asks.
8. Any new button, link or control must survive tests/e2e/click-everything. Only add `data-test-skip` to a control
   that would destroy real data or call an external service, with an HTML comment saying why.
9. Run tests through the npm scripts and read only the failing output.
10. When fixing a bug, first write a test that fails because of the bug, then fix it.

## Second Look (2026-12-13)

Starky's words: "send it to all my current projects including mother and have it apply it to the last build it had or
whatever it's currently working on". `secondlook.json` is this app's check set for Second Look, his shared check and
fresh-look step: every check in rule 5, the Swift type check (on the Mac), a secret check, watches for skipped tests,
runtime packages, paid CI and any change to safety.config.json or the test settings beyond a new logic file, then a
fresh Claude reads the change against the rules above. It also watches for notes, AI or paid services and the old name in what a build adds. Install it once in its own venv:
`python3 -m venv ~/.second-look && ~/.second-look/bin/python -m pip install "git+https://github.com/screenersbear/second-look@32d59a6d4af2944e2aeaedb0fadb5f0294b47b87"`.
When a change is ready to merge, after `npm ci`, run
`echo '{}' | PATH="$HOME/.second-look/bin:$HOME/.local/node/bin:$PATH" python3 -m secondlook run secondlook.json --card .second-look/report-card.html`
(the last commit; `{"branch": "...", "base": "main"}` for a branch). It runs rule 5's checks itself, so run them once,
through it. Ship merges; hold or fix lists what to look at. The Swift check runs only on the Mac.
