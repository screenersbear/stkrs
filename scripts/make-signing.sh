#!/bin/bash
# Makes this Mac's own signing certificate for STKRS builds, once (the way JOB SYSTEM does it). The Mac knows an app by
# its signature: signed ad hoc, every build is a new app to it, and it asks again for permission to quit and reopen your apps
# while it installs their updates. Signed with one certificate, every build is the same app, so it asks once.
#
# The certificate is self-signed and only for this Mac's builds. It lives in a keychain of its own, never the login
# keychain: SIGNING (below) holds signing.keychain-db and the password that unlocks it, made here and readable only by
# you. scripts/Setup.command signs with it when it's there (ad hoc otherwise).
#   scripts/make-signing.sh    make it (does nothing if it is there)

set -euo pipefail
SIGNING="$HOME/Library/Application Support/STKRS Signing"
KEYCHAIN="$SIGNING/signing.keychain-db"
NAME="STKRS Local Signing"
OPENSSL=/usr/bin/openssl # the Mac's own: Homebrew's newer one packs the certificate in a way the keychain cannot read

HAVE_KEYCHAIN=0
if [ -f "$KEYCHAIN" ] && [ -f "$SIGNING/password" ]; then
  security unlock-keychain -p "$(cat "$SIGNING/password")" "$KEYCHAIN"
  if security find-identity -p codesigning "$KEYCHAIN" | grep -q "\"$NAME\""; then
    echo "already made: $KEYCHAIN"
    exit 0
  fi
  HAVE_KEYCHAIN=1 # the keychain is there but its certificate is not: make the certificate again
fi
mkdir -p "$SIGNING"
chmod 700 "$SIGNING"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

# The keychain's password: random, kept beside it for Setup.command, readable only by you.
[ "$HAVE_KEYCHAIN" = 1 ] || ( umask 077; "$OPENSSL" rand -hex 24 > "$SIGNING/password" )
PASSWORD="$(cat "$SIGNING/password")"
PACK_PASSWORD="$("$OPENSSL" rand -hex 24)" # only for moving the key into the keychain, then gone

# A certificate for code signing only, good for ten years.
cat > "$WORK/cert.cnf" <<EOF
[req]
distinguished_name = dn
x509_extensions = ext
prompt = no
[dn]
CN = $NAME
[ext]
basicConstraints = critical,CA:false
keyUsage = critical,digitalSignature
extendedKeyUsage = critical,codeSigning
EOF
"$OPENSSL" req -x509 -newkey rsa:2048 -nodes -days 3650 -config "$WORK/cert.cnf" \
  -keyout "$WORK/key.pem" -out "$WORK/cert.pem" 2>/dev/null
"$OPENSSL" pkcs12 -export -inkey "$WORK/key.pem" -in "$WORK/cert.pem" -out "$WORK/identity.p12" -passout "pass:$PACK_PASSWORD"

# Its own keychain, left out of the keychains the Mac searches (the login keychain's list stays as it was), with
# codesign allowed to use the key without asking.
BEFORE=()
while IFS= read -r line; do BEFORE+=("$line"); done < <(security list-keychains -d user | sed -E 's/^ *"//; s/"$//')
if [ "$HAVE_KEYCHAIN" = 0 ]; then
  security create-keychain -p "$PASSWORD" "$KEYCHAIN"
  security set-keychain-settings "$KEYCHAIN" # no locking after a while
fi
security unlock-keychain -p "$PASSWORD" "$KEYCHAIN"
security import "$WORK/identity.p12" -k "$KEYCHAIN" -P "$PACK_PASSWORD" -T /usr/bin/codesign >/dev/null
security set-key-partition-list -S apple-tool:,apple:,codesign: -s -k "$PASSWORD" "$KEYCHAIN" >/dev/null
security list-keychains -d user -s "${BEFORE[@]}"
echo "made: $KEYCHAIN ($NAME)"
