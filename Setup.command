#!/bin/bash
# STKRS (first called Bandwagon): puts the engine and the screens in place, makes sure the notes folder is a private copy of his
# one sync repository (rounds-data, only its stkrs folder), and builds the app into Applications. Double-click this file
# once; after that STKRS runs it by itself for each merged change (bin/stkrs-updater.mjs). Run it again any time: it only
# changes what changed. Nothing is paid for, and his notes never go anywhere but his own private repo.
set -e
cd "$(dirname "$0")"
REPO="$(pwd)"
APP="/Applications/STKRS.app"
OLD_APP="/Applications/Bandwagon.app" # the name before STKRS (2026-12-02): taken away once STKRS.app is in place
SUPPORT="$HOME/Library/Application Support/stkrs"
NOTES="$HOME/Documents/STKRS"
NOTES_REPO="screenersbear/rounds-data" # the one private sync repository for all his apps (Starky, 2026-12-03)
FOLDER="stkrs/scraps" # where the scraps are in it (ui/logic/scrap-format.mjs)
# Until 2 December 2026 these had the first name, Bandwagon. Setup moves each one to its new name once, keeping everything.
OLD_SUPPORT="$HOME/Library/Application Support/bandwagon"
OLD_NOTES="$HOME/Documents/Bandwagon"
CONNECTED="$HOME/Library/Application Support/shakusky-brain/connected"
SIGNING="$HOME/Library/Application Support/STKRS Signing"
OLD_SIGNING="$HOME/Library/Application Support/Bandwagon Signing"
export PATH="$HOME/.local/node/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
# -a: when STKRS runs this itself, the app is one of its parents, which pgrep and pkill skip unless told.
# Stops STKRS for its update: the app (it only quits from its menu bar otherwise), its old name, and its engine.
stop_app() { pkill -a -x STKRS 2>/dev/null || true; pkill -a -x Bandwagon 2>/dev/null || true; pkill -a -f "bandwagon/app/bin/bandwagon-engine.mjs" 2>/dev/null || true; pkill -a -f "stkrs/app/bin/stkrs-engine.mjs" 2>/dev/null || true; sleep 2; }
# Moves a folder from its first name to its new one, once. Leaves both alone if the new one is already there.
move_once() { if [ -d "$1" ] && [ ! -e "$2" ]; then mv "$1" "$2" && echo "Moved $1 to $2."; fi; }
say() { printf "\n\033[1m%s\033[0m\n" "$1"; }

say "[1 of 4] Checking the tools"
command -v swiftc >/dev/null || { echo "Apple's Command Line Tools are missing. Run: xcode-select --install"; exit 1; }
command -v node >/dev/null || { echo "Node is missing. Install it with: brew install node"; exit 1; }
node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)' || { echo "Node 22 or newer is needed. Nothing was changed."; exit 1; }
command -v git >/dev/null || { echo "git is missing. Run: xcode-select --install"; exit 1; }

say "[2 of 4] The notes folder ($NOTES)"
# The app stops first, so nothing is writing while its folders get their new names.
if [ -d "$OLD_NOTES" ] || [ -d "$OLD_SUPPORT" ] || [ -d "$CONNECTED/bandwagon" ]; then
  stop_app
  move_once "$OLD_SUPPORT" "$SUPPORT"
  move_once "$CONNECTED/bandwagon" "$CONNECTED/stkrs"
  move_once "$OLD_SIGNING" "$SIGNING"
  move_once "$OLD_NOTES" "$NOTES" || true
  [ -d "$OLD_NOTES" ] && [ ! -d "$NOTES" ] && { NOTES="$OLD_NOTES"; echo "macOS did not let the notes folder move yet: STKRS keeps using $NOTES."; }
fi
# git signs in to GitHub through gh, so the private notes repo needs no password here.
if command -v gh >/dev/null && gh auth status >/dev/null 2>&1; then gh auth setup-git >/dev/null 2>&1 || true; fi
URL="https://github.com/$NOTES_REPO.git"
# A copy of only the stkrs folder of the one sync repository: the other apps' files and photos are never fetched here.
fresh_copy() {
  git clone -q --filter=blob:none --no-checkout "$URL" "$NOTES" \
    && git -C "$NOTES" sparse-checkout set --no-cone '/stkrs/' \
    && git -C "$NOTES" checkout -q main
}
WAS="$(git -C "$NOTES" remote get-url origin 2>/dev/null || true)"
if [ -d "$NOTES/.git" ] && [[ "$WAS" == *"$NOTES_REPO"* ]]; then
  echo "Already a private copy of $NOTES_REPO."
else
  # Until 3 December 2026 the notes had a repo of their own (stkrs-scraps). They move into the one sync repository
  # once: the old folder is kept beside it, untouched, and every scrap in it is copied across (it goes up on the next
  # beat). Scraps written before sync was ever set up are copied the same way.
  stop_app
  BEFORE=""
  if [ -d "$NOTES" ]; then
    [ -d "$NOTES/.git" ] && { git -C "$NOTES" add -A scraps >/dev/null 2>&1; git -C "$NOTES" -c user.name="STKRS on the Mac" -c user.email=stkrs@users.noreply.github.com commit -q -m "From the Mac" >/dev/null 2>&1; git -C "$NOTES" push -q origin HEAD:main >/dev/null 2>&1; } || true
    BEFORE="$NOTES (before the one sync repo)"
    [ -e "$BEFORE" ] && BEFORE="$BEFORE $(date +%Y%m%d-%H%M%S)"
    mv "$NOTES" "$BEFORE" && echo "Kept your notes folder as it was in: $BEFORE"
  fi
  if fresh_copy; then echo "Now a private copy of $NOTES_REPO (its stkrs folder)."
  else rm -rf "$NOTES"; mkdir -p "$NOTES/$FOLDER"; echo "Could not reach $NOTES_REPO: scraps stay on this Mac until Setup runs again online."; fi
  if [ -n "$BEFORE" ] && [ -d "$BEFORE/scraps" ]; then
    mkdir -p "$NOTES/$FOLDER"
    cp -n "$BEFORE"/scraps/*.md "$NOTES/$FOLDER/" 2>/dev/null || true
    echo "Copied your scraps across."
  fi
fi
mkdir -p "$NOTES/$FOLDER"

# Anything that has to be built is built first, beside the app: if that fails, Setup stops here and the STKRS that was
# running keeps running, all of it on the version it had.
say "[3 of 4] Checking the app itself"
STAMP="$(cat "$REPO"/mac/*.swift "$REPO/mac/Info.plist" | shasum -a 256 | cut -d' ' -f1)"
WAS_OPEN=0
pgrep -a -f "$APP/Contents/MacOS/STKRS" >/dev/null && WAS_OPEN=1
pgrep -a -f "$OLD_APP/Contents/MacOS/Bandwagon" >/dev/null && WAS_OPEN=1
bash "$REPO/scripts/make-signing.sh" 2>&1 || echo "The signing certificate could not be made, so macOS will ask again for what it allowed."
SIGN="-"
if [ -f "$SIGNING/signing.keychain-db" ] && [ -f "$SIGNING/password" ]; then
  security unlock-keychain -p "$(cat "$SIGNING/password")" "$SIGNING/signing.keychain-db" 2>/dev/null \
    && security find-identity -p codesigning "$SIGNING/signing.keychain-db" | grep -q '"STKRS Local Signing"' && SIGN="STKRS Local Signing"
fi
ADHOC=0
[ "$SIGN" != "-" ] && codesign -dv "$APP" 2>&1 | grep -q "Signature=adhoc" && ADHOC=1
if [ "$ADHOC" = 0 ] && [ "$(cat "$APP/Contents/Resources/shell-stamp" 2>/dev/null)" = "$STAMP" ]; then
  echo "The app is up to date."
  NEW=""
else
  echo "Building the app."
  BUILD="$(mktemp -d)"
  NEW="$BUILD/STKRS.app"
  mkdir -p "$NEW/Contents/MacOS" "$NEW/Contents/Resources"
  swiftc -O -swift-version 5 "$REPO"/mac/*.swift -framework AppKit -framework WebKit -framework ServiceManagement -framework Carbon \
    -o "$NEW/Contents/MacOS/STKRS"
  "$NEW/Contents/MacOS/STKRS" --make-icon "$BUILD/STKRS.iconset"
  iconutil -c icns "$BUILD/STKRS.iconset" -o "$NEW/Contents/Resources/STKRS.icns"
  cp "$REPO/mac/Info.plist" "$NEW/Contents/Info.plist"
  echo "$STAMP" > "$NEW/Contents/Resources/shell-stamp"
  bash "$REPO/scripts/sign-app.sh" "$NEW"
  # Signed ad hoc, macOS takes it for another app and asks for his Documents folder again, and STKRS waits for that
  # answer with nobody there. So an update it installs by itself never swaps a signed app for an unsigned one.
  if [ -n "${STKRS_UPDATE:-}" ] && codesign -dv "$NEW" 2>&1 | grep -q "Signature=adhoc" && ! codesign -dv "$APP" 2>&1 | grep -q "Signature=adhoc"; then
    echo "The new app could not be signed, so nothing was changed."; rm -rf "$BUILD"; exit 1
  fi
fi

say "[4 of 4] Putting it in place"
# The engine and the screens live outside the app, so updating them never changes the app itself and macOS keeps what it
# allowed it. The app is stopped first, so it never runs half of one version and half of another.
if [ "$WAS_OPEN" = 1 ]; then stop_app; fi
mkdir -p "$SUPPORT/app"
for part in bin engine ui; do rsync -a --delete "$REPO/$part/" "$SUPPORT/app/$part/"; done
cp "$REPO/package.json" "$SUPPORT/app/package.json"
if [ -n "$NEW" ]; then
  rm -rf "$APP"
  mv "$NEW" "$APP"
  rm -rf "$BUILD"
fi
# The version now in place, which the app compares with GitHub to update itself (engine/update.mjs).
git -C "$REPO" rev-parse HEAD > "$SUPPORT/version.txt" 2>/dev/null || rm -f "$SUPPORT/version.txt"
if [ -d "$OLD_APP" ]; then
  echo "Taking away the old Bandwagon app (it is STKRS now)."
  stop_app
  rm -rf "$OLD_APP"
fi

say "Done. Opening STKRS."
# After an update it installed by itself, STKRS comes back as it was: closed, behind other apps, or in front.
if [ -n "${STKRS_UPDATE:-}" ]; then open -g "$APP" --args --updated; else open -g "$APP"; fi
