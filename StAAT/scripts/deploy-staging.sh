#!/usr/bin/env bash
# Build the site and upload it to the password-protected staging subdomain on one.com.
#
# Settings live in StAAT/.env.staging (not committed; see .env.staging.example):
#   STAGING_SSH       SFTP login, user@host
#   STAGING_DIR       the subdomain's folder on the server, e.g. /webroots/3e7fc1bd
#   STAGING_HTPASSWD  full server path of the password file inside that folder
#   STAGING_URL       https address of the staging site
#   STAGING_CONTROL   optional: path of an open ssh control socket, so no password prompt
#   SSHPASS           optional (GitHub Action only): the SFTP password, used through sshpass
#
# The password file (.htpasswd) on the server is never touched. Every upload adds the
# password rules back to .htaccess, then checks the site still refuses visitors without one.
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env.staging ] || { echo "Missing StAAT/.env.staging (copy .env.staging.example)"; exit 1; }
# shellcheck disable=SC1091
source .env.staging
: "${STAGING_SSH:?}" "${STAGING_DIR:?}" "${STAGING_HTPASSWD:?}" "${STAGING_URL:?}"

case "$STAGING_DIR" in
  /webroots/www|/webroots/www/|*/webroots/www|*/webroots/www/|/|"")
    echo "Refusing: STAGING_DIR ($STAGING_DIR) looks like the live site"; exit 1 ;;
esac

SSH=(ssh)
[ -n "${SSHPASS:-}" ] && command -v sshpass >/dev/null && SSH=(sshpass -e ssh)
[ -n "${STAGING_CONTROL:-}" ] && [ -S "$STAGING_CONTROL" ] && SSH+=(-o "ControlPath=$STAGING_CONTROL")

# Make sure the password file exists and has at least one login before going any further.
if ! "${SSH[@]}" "$STAGING_SSH" "test -s '$STAGING_HTPASSWD'"; then
  echo "No password set in $STAGING_HTPASSWD; set one with: htpasswd -B -c $STAGING_HTPASSWD <user>"; exit 1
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
cat >> "$out/.htaccess" <<HT

# ---- Staging only (added by scripts/deploy-staging.sh) ----
AuthType Basic
AuthName "St Andrews Airport Transfer - private preview"
AuthUserFile $STAGING_HTPASSWD
Require valid-user
<IfModule mod_headers.c>
  Header always set X-Robots-Tag "noindex, nofollow"
  Header always set Cache-Control "private, no-store"
</IfModule>
HT

# No --chmod: the rsync that ships with macOS lacks it, and the built files are already 644/755.
rsync -rlz --delete --exclude=.htpasswd \
  -e "${SSH[*]}" "$out/" "$STAGING_SSH:$STAGING_DIR/"

code=$(curl -sS -o /dev/null -w '%{http_code}' "$STAGING_URL/?check=$RANDOM")
if [ "$code" = 401 ]; then
  echo "Uploaded. $STAGING_URL asks for a password (401), as it should."
else
  echo "WARNING: $STAGING_URL returned $code without a password, not 401. Check it now."; exit 1
fi
