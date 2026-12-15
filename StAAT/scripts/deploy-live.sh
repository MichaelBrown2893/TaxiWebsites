#!/usr/bin/env bash
# Build the site and upload it to the live website (www) on one.com.
#
# Settings live in StAAT/.env.staging (not committed; see .env.staging.example):
#   STAGING_SSH       SFTP login, user@host (the same login serves both folders)
#   LIVE_DIR          the live site's folder, /webroots/www
#   LIVE_URL          https://www.standrewsairporttransfer.co.uk
#   STAGING_CONTROL   optional: path of an open ssh control socket, so no password prompt
#   SSHPASS           optional (GitHub Action only): the SFTP password, used through sshpass
#
# The upload deletes anything on the server that isn't in the build, so it refuses to run while WordPress is
# still installed there (wp-config.php). The one-off switch from WordPress passed --first-switch, which also
# needs the backup in ~/backups to exist. WordPress's wp-content and wp-includes folders are kept for a few days
# after the switch (pages still in one.com's cache use their images and styles; .htaccess stops their PHP).
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env.staging ] || { echo "Missing StAAT/.env.staging (copy .env.staging.example)"; exit 1; }
# shellcheck disable=SC1091
source .env.staging
: "${STAGING_SSH:?}" "${LIVE_DIR:?}" "${LIVE_URL:?}"

FIRST_SWITCH=false
[ "${1:-}" = --first-switch ] && FIRST_SWITCH=true

SSH=(ssh)
[ -n "${SSHPASS:-}" ] && command -v sshpass >/dev/null && SSH=(sshpass -e ssh)
[ -n "${STAGING_CONTROL:-}" ] && [ -S "$STAGING_CONTROL" ] && SSH+=(-o "ControlPath=$STAGING_CONTROL")

if "${SSH[@]}" "$STAGING_SSH" "test -e '$LIVE_DIR/wp-config.php'"; then
  if ! $FIRST_SWITCH; then
    echo "WordPress is still installed in $LIVE_DIR. Refusing: this upload would delete it."; exit 1
  fi
  "${SSH[@]}" "$STAGING_SSH" "test -s ~/backups/www-wordpress-2026-12-15.tar.gz" ||
    { echo "No WordPress backup in ~/backups; make one before switching."; exit 1; }
  echo "Switching $LIVE_DIR from WordPress to the new site (backup found)."
fi

# Prices arrive from the owner's Sheet as commits by the GitHub Action. Uploading from an older checkout
# would put the old prices back, so stop if GitHub has commits this checkout doesn't.
if git fetch -q origin main 2>/dev/null && ! git merge-base --is-ancestor origin/main HEAD; then
  echo "GitHub has newer commits (perhaps new prices from the Sheet). Run git pull first."; exit 1
fi

npm run build

out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
cp -R dist/. "$out/"
chmod 755 "$out"

# --delete-after: new files are all in place before anything old goes.
rsync -rlz --delete-after \
  --exclude=/wp-content/ --exclude=/wp-includes/ \
  -e "${SSH[*]}" "$out/" "$STAGING_SSH:$LIVE_DIR/"

# The cache-busting query skips one.com's cache, so this checks the files just uploaded.
page=$(curl -sS -D - "$LIVE_URL/?check=$RANDOM$RANDOM")
code=$(printf '%s' "$page" | awk 'NR==1 {print $2}')
if [ "$code" != 200 ]; then echo "WARNING: $LIVE_URL answered $code, not 200. Check it now."; exit 1; fi
if printf '%s' "$page" | grep -qi 'x-robots-tag: noindex\|wp-json\|private preview'; then
  echo "WARNING: $LIVE_URL looks wrong (WordPress or staging settings). Check it now."; exit 1
fi
printf '%s' "$page" | grep -q '/assets/' || { echo "WARNING: $LIVE_URL isn't serving the new site. Check it now."; exit 1; }
echo "Uploaded. $LIVE_URL is serving the new site (200)."
