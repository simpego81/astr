#!/usr/bin/env bash
# deploy/publish.sh — uploads dist/ to the site over FTPS and reads every file back to compare hashes.
# Secrets arrive ONLY as environment variables (never interpolated into this script's text).
# GitHub is the deploy pipeline only: this script does not touch the research data.
set -euo pipefail

# No secrets yet? Skip instead of failing: a missing deploy credential is a configuration state, not a broken build.
if [ -z "${FTP_SERVER:-}" ] || [ -z "${FTP_USER:-}" ] || [ -z "${FTP_PASS:-}" ]; then
  echo "::warning::FTP secrets are not set (FTP_SERVER/FTP_USER/FTP_PASS): nothing was published. See deploy/README.md."
  exit 0
fi
FTP_PATH="${FTP_PATH:-htdocs}"

CURL_OPTS=(--fail --silent --show-error --ftp-create-dirs --connect-timeout 20 --max-time 300)
if [ "${FTP_INSECURE:-0}" = "1" ]; then
  echo "WARNING: FTP_INSECURE=1 -> plain FTP, the password travels in clear."
else
  CURL_OPTS+=(--ssl-reqd)
fi

base="ftp://${FTP_SERVER}/${FTP_PATH}"
files=$(node -e "const m=require('./dist/manifest.json');for(const f of m.files)console.log(f.path)")

echo "== upload =="
for f in $files; do
  echo "  -> $f"
  curl "${CURL_OPTS[@]}" -u "${FTP_USER}:${FTP_PASS}" -T "dist/$f" "${base}/$f"
done

echo "== read-back =="
fail=0
for f in $files; do
  want=$(node -e "const m=require('./dist/manifest.json');const x=m.files.find(y=>y.path===process.argv[1]);process.stdout.write(x.sha256)" "$f")
  tmp=$(mktemp)
  curl "${CURL_OPTS[@]}" -u "${FTP_USER}:${FTP_PASS}" -o "$tmp" "${base}/$f"
  got=$(sha256sum "$tmp" | awk '{print $1}')
  rm -f "$tmp"
  if [ "$want" = "$got" ]; then
    echo "  OK   $f"
  else
    echo "  FAIL $f  want=$want got=$got"
    fail=1
  fi
done

if [ "$fail" != "0" ]; then
  echo "deploy FAILED: at least one file did not match after upload."
  exit 1
fi
echo "deploy OK: every published file matches its build hash."
