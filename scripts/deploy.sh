#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."

# Node parses .env because sourcing it would break on unquoted paths with spaces.
target=$(node --env-file-if-exists=.env -p 'process.env.DEPLOY_DIST_PATH ?? ""')
: "${target:?DEPLOY_DIST_PATH is required}"

if [[ ! -f dist/module.json ]]; then
  echo "dist/ is not built: run 'bun run build' first" >&2
  exit 1
fi

if [[ -e $target || -L $target ]]; then
  # read fails on EOF; the empty reply then counts as "no".
  read -rp "Delete and replace $target? [y/N] " reply || true
  if [[ $reply != [yY]* ]]; then
    echo "Aborted: $target left unchanged" >&2
    exit 1
  fi
  rm -rf -- "$target"
fi

mkdir -p -- "$target"
cp -Rf -- dist/. "$target"
